"use client";

import { useEffect } from "react";
import React from "react";

import styles from "./AddUserRolePopup.module.css";

import DsSingleSelect from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";

import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
import ConfirmationPopup from "../confirmation-popup/ConfirmationPopup";
import AddUserRoleTable from "./AddUserRoleTable";
import AddCheckBox from "./AddCheckBox";
import useAddUserRole from "@/User-Role-Permission/hooks/add-user/useAddUserRole";
import { POPUP_ID } from "@/User-Role-Permission/constants/addUserConstant";

interface AddUserRolePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

const AddUserRolePopup = ({ isOpen, onClose, onRefresh }: AddUserRolePopupProps) => {
  const organizationId = useOrganizationId();
  const {
    // states
    searchTimer,
    searchRequestId,

    addUserOptions,

    addSelectedUser,
    setAddSelectedUser,

    addRoleOptions,
    setAddRoleOptions,
    addSelectedRole,

    addAppOptions,
    addUnitOptions,
    setAddUnitOptions,

    assignmentRows,

    isSaving,
    isSaved,
    isDirty,

    userSelectKey,
    editingRowId,

    //handler

    handleEditRow,
    handleCheckboxSave,
    handleCheckboxClose,

    addAssignmentRow,
    removeAssignmentRow,
    handleAppChange,
    handleUnitsChange,

    handleRequestClose: requestpopupclose,
    handleCancel,
    handleConfirmLeave,

    //fetchers
    fetchOrganizationUnits,
    fetchRoles,
    handleRoleChange,
    handleUserSearch,
    fetchAllUsers,
    handleSubmit,
  } = useAddUserRole(organizationId, onClose, onRefresh);

  // OPEN / CLOSE POPUP
  useEffect(() => {
    if (isOpen) {
      OpenPopup(POPUP_ID);

      void fetchAllUsers();

      if (organizationId !== undefined) {
        void fetchRoles();
        void fetchOrganizationUnits();
      } else {
        setAddRoleOptions([]);
        setAddUnitOptions([]);
      }
    } else {
      ClosePopup(POPUP_ID);
    }
  }, [isOpen, organizationId, fetchAllUsers, fetchRoles, fetchOrganizationUnits]);

  // CLEANUP PENDING SEARCH
  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      searchRequestId.current += 1;
    };
  }, []);

  // SUBMIT BUTTON VALIDATION
  const isSubmitDisabled =
    isSaving ||
    !addSelectedUser ||
    !addSelectedRole ||
    assignmentRows.some((row) => !row.selectedApp || row.selectedUnits.length === 0);

  const handleRequestClose = () => {
    requestpopupclose();

    if (isDirty) {
      OpenPopup(POPUP_ID);
    }
  };

  const handleCancelUnsavedChnages = () => {
    handleCancel();
    OpenPopup(POPUP_ID);
  };
  // JSX
  return (
    <>
      <DsPopup
        id={POPUP_ID}
        title="Create"
        size="large"
        position="center"
        onClose={handleRequestClose}
      >
        <div className={styles.addPopupContainer}>
          <div className={styles.addFieldSingleSelecteRow}>
            <div className={styles.addSingleSelectField}>
              <label className={styles.addSingleSelectLabel} htmlFor="AddUser">
                User
              </label>

              <DsSingleSelect
                key={userSelectKey}
                id="AddUser"
                label="Select User"
                placeholder="Select User"
                isRequired={true}
                isTypeSearchable={true}
                options={addUserOptions}
                selectedOption={addSelectedUser}
                setSelectOption={setAddSelectedUser}
                onChange={handleUserSearch}
              />
            </div>

            <div className={styles.addSingleSelectField}>
              <label className={styles.addSingleSelectLabel} htmlFor="AddRole">
                Role
              </label>

              <DsSingleSelect
                id="AddRole"
                label="Select Role"
                placeholder="Select Role"
                isRequired={true}
                isTypeSearchable={true}
                options={addRoleOptions}
                selectedOption={addSelectedRole}
                setSelectOption={handleRoleChange}
                disable={!addSelectedUser}
              />
            </div>
          </div>

          <p className={styles.addcontainerlabel}>Select Apps &amp; Locations</p>

          <div className={styles.assignmentSection}>
            {isOpen && (
              <AddUserRoleTable
                rows={assignmentRows}
                appOptions={addAppOptions}
                unitOptions={addUnitOptions}
                isAppDisabled={!addSelectedRole}
                isUnitDisabled={!addSelectedRole}
                onAppChange={handleAppChange}
                onUnitsChange={handleUnitsChange}
                onAddRow={addAssignmentRow}
                onRemoveRow={removeAssignmentRow}
                onEditRow={handleEditRow}
              />
            )}
          </div>
          <div>
            {(() => {
              const editingRow = assignmentRows.find((row) => row.id === editingRowId);

              return (
                <AddCheckBox
                  isOpen={editingRow !== undefined}
                  roleName={addSelectedRole?.label ?? ""}
                  appName={editingRow?.selectedApp?.label ?? ""}
                  locations={editingRow?.selectedUnits ?? []}
                  locationFlags={editingRow?.locationFlags}
                  onSave={handleCheckboxSave}
                  onClose={handleCheckboxClose}
                />
              );
            })()}
          </div>

          <div className={styles.addFooterContainer}>
            <DsButton
              label={isSaving ? "Saving..." : "Submit"}
              buttonColor="btnPrimary"
              buttonViewStyle="btnContained"
              disable={isSubmitDisabled}
              onClick={handleSubmit}
            />
          </div>
        </div>
      </DsPopup>
      {isSaved && (
        <ConfirmationPopup
          POPUP_ID="addConfirmationPopup"
          isOpen={isSaved}
          onCancel={handleCancelUnsavedChnages}
          onLeave={handleConfirmLeave}
        />
      )}
    </>
  );
};

export default React.memo(AddUserRolePopup);
