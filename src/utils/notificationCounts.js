export function getUnseenAlertCount(alerts, seenAlertIds) {
  return alerts.filter(
    (alert) => !alert.isResolved
      && alert.daysAgo != null
      && alert.daysAgo <= 1
      && !seenAlertIds.includes(alert.id)
  ).length;
}

export function getPendingApprovalCount(approvals) {
  return approvals.filter(
    (approval) => String(approval.status || "").toLowerCase() === "pending"
  ).length;
}

export function getHyQualDocumentTitle(notificationCount) {
  return notificationCount > 0 ? `HyQual (${notificationCount})` : "HyQual";
}
