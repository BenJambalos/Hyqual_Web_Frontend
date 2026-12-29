// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import AccountApproval from "./AccountApproval";

const mocks = vi.hoisted(() => ({
  approveAccount: vi.fn(),
  rejectAccount: vi.fn(),
  refresh: vi.fn(),
  approvals: [],
}));

vi.mock("../../api/client", () => ({
  api: {
    approveAccount: mocks.approveAccount,
    rejectAccount: mocks.rejectAccount,
  },
}));

vi.mock("../../hooks/useCollection", () => ({
  useCollection: () => ({
    items: mocks.approvals,
    loading: false,
    error: null,
    refresh: mocks.refresh,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.approvals = [];
});

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountApproval />
    </MemoryRouter>,
  );
}

describe("AccountApproval actions", () => {
  it("approves the pending account and refreshes the list", async () => {
    const user = userEvent.setup();
    mocks.approvals = [{
      id: "12",
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      role: "Farm Owner",
      status: "Pending",
    }];
    mocks.approveAccount.mockResolvedValue(undefined);

    renderPage();
    await user.click(screen.getByRole("button", { name: /approve/i }));

    await waitFor(() => {
      expect(mocks.approveAccount).toHaveBeenCalledWith("12");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("rejects the pending account and refreshes the list", async () => {
    const user = userEvent.setup();
    mocks.approvals = [{
      id: "13",
      firstName: "Grace",
      lastName: "Hopper",
      email: "grace@example.com",
      role: "Farm Owner",
      status: "Pending",
    }];
    mocks.rejectAccount.mockResolvedValue(undefined);

    renderPage();
    await user.click(screen.getByRole("button", { name: /^reject$/i }));
    expect(mocks.rejectAccount).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Reject and delete" }));

    await waitFor(() => {
      expect(mocks.rejectAccount).toHaveBeenCalledWith("13");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("offers deletion instead of approval for legacy rejected accounts", async () => {
    const user = userEvent.setup();
    mocks.approvals = [{
      id: "14",
      firstName: "Katherine",
      lastName: "Johnson",
      email: "katherine@example.com",
      role: "Farm Owner",
      status: "Rejected",
    }];
    mocks.rejectAccount.mockResolvedValue(undefined);

    renderPage();

    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /delete rejected account/i }));
    await user.click(screen.getByRole("button", { name: "Delete account" }));

    await waitFor(() => {
      expect(mocks.rejectAccount).toHaveBeenCalledWith("14");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });
});
