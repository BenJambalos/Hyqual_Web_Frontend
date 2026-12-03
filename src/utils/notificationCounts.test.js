import { describe, expect, it } from "vitest";
import {
  getHyQualDocumentTitle,
  getPendingApprovalCount,
  getUnseenAlertCount,
} from "./notificationCounts";

describe("notificationCounts", () => {
  it("counts recent unresolved alerts that have not been seen", () => {
    expect(getUnseenAlertCount([
      { id: "new", daysAgo: 0 },
      { id: "seen", daysAgo: 1 },
      { id: "resolved", daysAgo: 0, isResolved: true },
      { id: "old", daysAgo: 2 },
    ], ["seen"])).toBe(1);
  });

  it("counts only pending account approvals", () => {
    expect(getPendingApprovalCount([
      { status: "pending" },
      { status: "rejected" },
      { status: "PENDING" },
    ])).toBe(2);
  });

  it("adds a count to the HyQual title only when notifications exist", () => {
    expect(getHyQualDocumentTitle(0)).toBe("HyQual");
    expect(getHyQualDocumentTitle(3)).toBe("HyQual (3)");
  });
});
