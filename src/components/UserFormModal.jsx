import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Modal from "./Modal";
import { normalizePhoneNumber, PHONE_NUMBER_ERROR, sanitizePhoneInput } from "../utils/phoneNumber";
import { isValidEmail } from "../utils/email";
import "./UserFormModal.css";

const emptyForm = {
  firstName: "", lastName: "", middleName: "", phone: "", email: "",
  password: "", role: "BFAR Admin", farmName: "", street: "", barangay: "", city: "",
};

function UserFormModal({ mode, initialData, onClose, onSubmit, onArchiveClick, allowEmailEdit = false }) {
  const [form, setForm] = useState(initialData
    ? { ...initialData, phone: initialData.phone || "" }
    : emptyForm);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isSuperadmin = form.role === "Superadmin";
  const isFarmOwner = form.role === "Farm Owner";

  const handleChange = (field) => (e) => {
    const value = field === "phone" ? sanitizePhoneInput(e.target.value) : e.target.value;
    setForm({ ...form, [field]: value });
    if (field === "email" && emailError) {
      setEmailError(isValidEmail(value) ? "" : "Invalid email address.");
    }
    if (field === "phone" && phoneError) {
      setPhoneError(value.trim() && !normalizePhoneNumber(value) ? PHONE_NUMBER_ERROR : "");
    }
  };

  const handlePhoneBlur = () => {
    const phone = normalizePhoneNumber(form.phone);
    if (phone) setForm((current) => ({ ...current, phone }));
    setPhoneError(form.phone.trim() && !phone ? PHONE_NUMBER_ERROR : "");
  };

  const handleSubmit = async () => {
    setError("");
    setEmailError("");
    setPasswordError("");
    if ((mode === "add" || allowEmailEdit) && !isValidEmail(form.email)) {
      setEmailError("Invalid email address.");
      return;
    }
    if ((mode === "add" || form.password) && form.password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }

    const phone = normalizePhoneNumber(form.phone);
    if (String(form.phone || "").trim() && !phone) {
      setPhoneError(PHONE_NUMBER_ERROR);
      return;
    }
    setPhoneError("");

    setSaving(true);
    try {
      const submittedForm = { ...form, phone };
      if (mode === "add") {
        submittedForm.email = form.email.trim();
      } else {
        if (!allowEmailEdit) delete submittedForm.email;
        if (!submittedForm.password) delete submittedForm.password;
      }
      await onSubmit(submittedForm);
      onClose();
    } catch (submitError) {
      console.error("Unable to save user:", submitError);
      setError(submitError.message || "Unable to save this user.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="user-form-content">
        <h2>{mode === "add" ? "Add User" : "Edit User"}</h2>

        <div className="uf-row">
          <div className="uf-field">
            <label>First name</label>
            <input value={form.firstName} onChange={handleChange("firstName")} placeholder="First name" />
          </div>
          <div className="uf-field">
            <label>Last name</label>
            <input value={form.lastName} onChange={handleChange("lastName")} placeholder="Last name" />
          </div>
        </div>

        <div className="uf-row">
          <div className="uf-field">
            <label>Middle name</label>
            <input value={form.middleName} onChange={handleChange("middleName")} placeholder="Middle name" />
          </div>
          <div className="uf-field uf-phone-field">
            <label>Phone no.</label>
            <input
              type="tel"
              inputMode="numeric"
              value={form.phone}
              onChange={handleChange("phone")}
              onBlur={handlePhoneBlur}
              placeholder="09xx xxx xxxx"
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "user-phone-error" : undefined}
            />
            {phoneError && <p className="phone-field-error" id="user-phone-error" role="alert">{phoneError}</p>}
          </div>
        </div>

        <div className="uf-field">
          <label>Email address</label>
          <input
            type="email"
            value={form.email}
            onChange={handleChange("email")}
            readOnly={mode === "edit" && !allowEmailEdit}
            placeholder="Email address"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "user-email-error" : undefined}
          />
          {emailError && <p className="uf-field-error" id="user-email-error" role="alert">{emailError}</p>}
        </div>

        {(mode === "add" || mode === "edit") && (
          <div className="uf-field">
            <label htmlFor="user-password">Password</label>
            <div className="uf-password-wrapper">
              <input
                id="user-password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={handleChange("password")}
                placeholder={mode === "add" ? "At least 6 characters" : "Leave blank to keep current password"}
                minLength={6}
                required={mode === "add"}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "user-password-error" : undefined}
              />
              <button
                type="button"
                className="uf-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {passwordError && <p className="uf-field-error" id="user-password-error" role="alert">{passwordError}</p>}
          </div>
        )}

        <label className="uf-section-label">Role</label>
        {mode === "add" ? (
          <div className="uf-row uf-role-options">
            <button
              type="button"
              className={"uf-role-btn" + (isSuperadmin ? " uf-role-btn-active" : "")}
              onClick={() => setForm({ ...form, role: "Superadmin" })}
            >
              Superadmin
            </button>
            <button
              type="button"
              className={"uf-role-btn" + (form.role === "BFAR Admin" ? " uf-role-btn-active" : "")}
              onClick={() => setForm({ ...form, role: "BFAR Admin" })}
            >
              BFAR Administrator
            </button>
            <button
              type="button"
              className={"uf-role-btn" + (isFarmOwner ? " uf-role-btn-active" : "")}
              onClick={() => setForm({ ...form, role: "Farm Owner" })}
            >
              Aquafarm Owner
            </button>
          </div>
        ) : (
          <div className="uf-role-locked">{form.role}</div>
        )}

        {isFarmOwner && (
          <div className="uf-field">
            <label>Aquafarm Name</label>
            <input value={form.farmName} onChange={handleChange("farmName")} placeholder="Aquafarm name" />
          </div>
        )}

        <label className="uf-section-label">User Address</label>
        <div className="uf-row-3">
          <input value={form.street} onChange={handleChange("street")} placeholder="Street" />
          <input value={form.barangay} onChange={handleChange("barangay")} placeholder="Barangay" />
          <input value={form.city} onChange={handleChange("city")} placeholder="City" />
        </div>

        <div className="uf-footer">
          {mode === "edit" && onArchiveClick ? (
            <button className="uf-archive-btn" onClick={onArchiveClick}>Deactivate</button>
          ) : <span />}
          <div className="uf-footer-right">
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="uf-cancel-btn" onClick={onClose}>Cancel</button>
            <button className="uf-submit-btn" onClick={handleSubmit} disabled={saving}>
              {saving ? "Saving..." : mode === "add" ? "Add user" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default UserFormModal;