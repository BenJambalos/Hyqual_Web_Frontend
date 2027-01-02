// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import UserManagement from "./UserManagement";

const mocks = vi.hoisted(() => ({
  addUser: vi.fn(),
  updateUser: vi.fn(),
  archiveUser: vi.fn(),
  users: [],
}));

vi.mock("../../hooks/useUsers", () => ({
  useUsers: () => ({
    users: mocks.users,
    addUser: mocks.addUser,
    updateUser: mocks.updateUser,
    archiveUser: mocks.archiveUser,
  }),
}));

vi.mock("../../hooks/useFarms", () => ({ useFarms: () => ({ farms: [] }) }));
vi.mock("../../hooks/useCollection", () => ({ useCollection: () => ({ items: [] }) }));
vi.mock("../../hooks/useUserPresence", () => ({ useUserPresence: () => ({}) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.users = [];
});

describe("UserManagement", () => {
  it("shows row actions in View, Edit, Deactivate order", () => {
    mocks.users = [{
      id: "user-1",
      firstName: "Jane",
      lastName: "Doe",
      email: "jane@example.com",
      role: "Farm Owner",
      status: "active",
    }];

    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const row = screen.getByText("Jane Doe").closest(".um-table-row");
    const actions = within(row.querySelector(".um-row-actions"))
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));

    expect(actions).toEqual([
      "View profile for Jane Doe",
      "Edit account for Jane Doe",
      "Deactivate account for Jane Doe",
    ]);
    expect(screen.getByRole("button", { name: "Deactivated" })).toBeInTheDocument();
  });

  it("shows the single superadmin with a badge and allows viewing the profile", async () => {
    const user = userEvent.setup();
    mocks.users = [{
      id: "superadmin-1",
      firstName: "Alex",
      lastName: "Admin",
      email: "alex@example.com",
      role: "Superadmin",
      status: "active",
    }];

    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const row = screen.getByText("Alex Admin").closest(".um-table-row");
    expect(within(row).getByText("Superadmin")).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Deactivate account for Alex Admin" }))
      .not.toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "View profile for Alex Admin" }));

    const profile = document.querySelector(".um-profile-content");
    expect(within(profile).getByText("SUPERADMIN")).toBeInTheDocument();
    expect(within(profile).getByText("Superadmin")).toBeInTheDocument();
  });

  it("allows editing the superadmin login email without offering deactivation", async () => {
    const user = userEvent.setup();
    mocks.users = [{
      id: "superadmin-1",
      firstName: "Alex",
      lastName: "Admin",
      email: "alex@example.com",
      role: "Superadmin",
      status: "active",
    }];

    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const row = screen.getByText("Alex Admin").closest(".um-table-row");
    await user.click(within(row).getByRole("button", { name: "Edit account for Alex Admin" }));

    expect(screen.getByPlaceholderText("Email address")).not.toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Deactivate" })).not.toBeInTheDocument();
  });

  it("asks for confirmation before creating a BFAR Admin and submits only after confirmation", async () => {
    const user = userEvent.setup();
    mocks.addUser.mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const addButtons = screen.getAllByRole("button", { name: /add user/i });
    await user.click(addButtons[addButtons.length - 1]);
    await user.type(screen.getByPlaceholderText("First name"), "New");
    await user.type(screen.getByPlaceholderText("Last name"), "Admin");
    await user.type(screen.getByPlaceholderText("Email address"), "admin@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    const submitButtons = screen.getAllByRole("button", { name: /add user/i });
    await user.click(submitButtons[submitButtons.length - 1]);

    expect(await screen.findByText(/if an active bfar admin account exists, it will be disabled/i))
      .toBeInTheDocument();
    expect(mocks.addUser).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(mocks.addUser).toHaveBeenCalledWith(expect.objectContaining({
      role: "BFAR Admin",
      email: "admin@example.com",
      replaceActiveAdmin: true,
    }));
  });

  it("offers Superadmin and confirms replacement before creating the account", async () => {
    const user = userEvent.setup();
    mocks.addUser.mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const addButtons = screen.getAllByRole("button", { name: /add user/i });
    await user.click(addButtons[0]);
    await user.type(screen.getByPlaceholderText("First name"), "New");
    await user.type(screen.getByPlaceholderText("Last name"), "Superadmin");
    await user.type(screen.getByPlaceholderText("Email address"), "superadmin@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Superadmin" }));
    const submitButtons = screen.getAllByRole("button", { name: /add user/i });
    await user.click(submitButtons[submitButtons.length - 1]);

    expect(await screen.findByText(/the active superadmin account will be disabled/i))
      .toBeInTheDocument();
    expect(mocks.addUser).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(mocks.addUser).toHaveBeenCalledWith(expect.objectContaining({
      role: "Superadmin",
      email: "superadmin@example.com",
      replaceActiveSuperadmin: true,
    }));
  });

});
