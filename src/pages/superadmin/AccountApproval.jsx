import { useState } from "react";
import { X } from "lucide-react";
import SuperadminSidebar from "../../components/SuperadminSidebar";
import ConfirmModal from "../../components/ConfirmModal";
import Modal from "../../components/Modal";
import { api } from "../../api/client";
import { useCollection } from "../../hooks/useCollection";
import "../Dashboard.css";
import "./SuperadminOverview.css";
import "./AccountApproval.css";

const tabs = ["All", "BFAR Admin", "Farm Owner"];

function AccountApproval() {
  const [activeTab, setActiveTab] = useState("All");
  const [selected, setSelected] = useState(null);
  const [confirmReject, setConfirmReject] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actingOn, setActingOn] = useState(null);
  const { items: approvals, loading, error, refresh } = useCollection("approvals");

  const filteredApprovals = approvals.filter(
    (a) => activeTab === "All" || a.role === activeTab
  );

  const handleApprove = async (id) => {
    const account = approvals.find((item) => item.id === id);
    if (account?.status !== "Pending") {
      setActionError("Only pending accounts can be approved.");
      return;
    }

    setActionError("");
    setActingOn(id);
    try {
      await api.approveAccount(id);
      setSelected(null);
      refresh();
    } catch (error) {
      console.error("Unable to approve account:", error);
      setActionError(error.message || "Unable to approve this account.");
    } finally {
      setActingOn(null);
    }
  };

  const handleReject = async (id) => {
    const account = approvals.find((item) => item.id === id);
    if (!["Pending", "Rejected"].includes(account?.status)) {
      setActionError("Only pending or rejected accounts can be removed.");
      return;
    }

    setActionError("");
    setSelected(null);
    setConfirmReject(account);
  };

  if (loading) return <p style={{ padding: 40 }}>Loading approvals...</p>;
  if (error) return <p style={{ padding: 40 }}>Unable to load approvals.</p>;

  return (
    <div className="dashboard-layout">
      <SuperadminSidebar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>Account Approval</h1>
          </div>
          <div className="header-actions">
            <span className="superadmin-badge">SUPERADMIN</span>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: 20 }}>
          {tabs.map((tab) => (
            <button
              key={tab}
              className={"filter-pill" + (activeTab === tab ? " filter-pill-active" : "")}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        {actionError && <p className="login-error" role="alert">{actionError}</p>}

        <div className="approval-list">
          {filteredApprovals.length === 0 && (
            <p className="approval-empty">No pending approvals in this category.</p>
          )}

          {filteredApprovals.map((acc) => (
            <div className="approval-card" key={acc.id} onClick={() => setSelected(acc)}>
              <div className="approval-card-main">
                <div className="approval-card-top">
                  <h3>{[acc.firstName, acc.middleName, acc.lastName].filter(Boolean).join(" ")}</h3>
                  <span className="role-pill">{acc.role}</span>
                </div>
                {acc.farmName && <p className="approval-farm-name">{acc.farmName}</p>}
                <span className={"approval-status approval-status-" + acc.status.toLowerCase()}>
                  {acc.status}
                </span>
                <div className="approval-meta-row">
                  <span>{[acc.street, acc.barangay, acc.city, acc.province, acc.zip].filter(Boolean).join(", ")}</span>
                  <span>{acc.email}</span>
                  <span>{acc.phone}</span>
                  <span>{acc.submittedAt}</span>
                </div>
              </div>

              <div className="approval-card-actions" onClick={(e) => e.stopPropagation()}>
                {acc.status === "Rejected" ? (
                  <button
                    className="approval-reject-btn"
                    disabled={actingOn === acc.id}
                    onClick={() => handleReject(acc.id)}
                  >
                    <X size={14} /> {actingOn === acc.id ? "Deleting..." : "Delete rejected account"}
                  </button>
                ) : (
                  <>
                    <button
                      className="approval-reject-btn"
                      disabled={actingOn === acc.id}
                      onClick={() => handleReject(acc.id)}
                    >
                      <X size={14} /> {actingOn === acc.id ? "Rejecting..." : "Reject"}
                    </button>
                    <button
                      className="approval-approve-btn"
                      disabled={actingOn === acc.id}
                      onClick={() => handleApprove(acc.id)}
                    >
                      {actingOn === acc.id ? "Approving..." : "✓ Approve"}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="approval-modal-content">
            <div className="approval-modal-header">
              <div className="approval-modal-avatar">
                {(selected.firstName?.[0] || "U")}{(selected.lastName?.[0] || "")}
              </div>
              <div>
                <h2>{[selected.firstName, selected.middleName, selected.lastName].filter(Boolean).join(" ")}</h2>
                <span className="role-pill">{selected.role}</span>
              </div>
            </div>

            <p className="approval-modal-status">
              {selected.status === "Rejected"
                ? `Rejected ${selected.submittedAt || ""} — remove the application to release its login credentials.`
                : `Submitted ${selected.submittedAt} — Pending verification`}
            </p>

            {selected.farmName && (
              <>
                <p className="approval-section-label">FARM INFORMATION</p>
                <div className="approval-detail-row">
                  <span>Farm name</span>
                  <strong>{selected.farmName}</strong>
                </div>
                <div className="approval-detail-row">
                  <span>Registered ponds</span>
                  <strong>{selected.pondCount} ponds listed</strong>
                </div>
              </>
            )}

            <p className="approval-section-label">CONTACT DETAILS</p>
            <div className="approval-detail-row">
              <span>Location</span>
              <strong>{[selected.street, selected.barangay, selected.city, selected.province, selected.zip].filter(Boolean).join(", ")}</strong>
            </div>
            <div className="approval-detail-row">
              <span>Email</span>
              <strong>{selected.email}</strong>
            </div>
            <div className="approval-detail-row">
              <span>Phone</span>
              <strong>{selected.phone}</strong>
            </div>

            <div className="approval-modal-footer">
              {selected.status === "Rejected" ? (
                <button
                  className="approval-modal-reject-btn"
                  disabled={actingOn === selected.id}
                  onClick={() => handleReject(selected.id)}
                >
                  {actingOn === selected.id ? "Deleting..." : "Delete rejected account"}
                </button>
              ) : (
                <>
                  <button
                    className="approval-modal-reject-btn"
                    disabled={actingOn === selected.id}
                    onClick={() => handleReject(selected.id)}
                  >
                    {actingOn === selected.id ? "Rejecting..." : "Reject"}
                  </button>
                  <button
                    className="approval-modal-approve-btn"
                    disabled={actingOn === selected.id}
                    onClick={() => handleApprove(selected.id)}
                  >
                    {actingOn === selected.id ? "Approving..." : "Approve"}
                  </button>
                </>
              )}
            </div>
          </div>
        </Modal>
      )}

      {confirmReject && (
        <ConfirmModal
          title={confirmReject.status === "Rejected" ? "Delete this rejected account?" : "Reject this application?"}
          message={confirmReject.status === "Rejected"
            ? "This permanently deletes the rejected account and its profile, releasing its email and username for registration."
            : "This permanently deletes the pending account and its profile, releasing its email and username for registration."}
          confirmLabel={confirmReject.status === "Rejected" ? "Delete account" : "Reject and delete"}
          danger
          onClose={() => setConfirmReject(null)}
          onConfirm={async () => {
            await api.rejectAccount(confirmReject.id);
            setConfirmReject(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

export default AccountApproval;