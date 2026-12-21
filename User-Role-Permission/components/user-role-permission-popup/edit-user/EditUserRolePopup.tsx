"use client";

import React, { useEffect } from "react";
import style from "./EditUserRolePopup.module.css";
import { OrganizationUnit } from "@/User-Role-Permission/types/type";
import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import DsName from "@/lib/Elements/DsComponents/DsName/DsName";
import Loader from "@/lib/Elements/DsComponents/DsLoader/loader";

import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
import EditUserRoleTable from "./EditUserRoleTable";
import useEditUserRole from "@/User-Role-Permission/hooks/user-role-permission-popup/edit-user/useEditUserRole";
import ConfirmationPopup from "../confirmation-popup/ConfirmationPopup";

export interface EditUserRolePopupProps {
  userId: number;
  userName: string;
  organizationUnits: OrganizationUnit[];
  isLoadingOrganizationUnits: boolean;
  onClose: () => void;
  onRefresh: () => void;
}
const EditUserRolePopup = ({
  userId,
  userName,
  onClose,
  onRefresh,
  organizationUnits,
  isLoadingOrganizationUnits,
}: EditUserRolePopupProps): React.ReactElement => {
  const selectedOrganizationId = useOrganizationId();
  const {
    // state
    roleOptions,
    userRoleAssignments,
    roleApps,
    appRows,

    locationsByRoleId,
    draftLocationsByRowId,
    assignmentFlags,
    allLocationOptions,
    changedRoleIds,
    isDirty,
    isLoading,
    isSaving,
    showUnsavedPopup,

    // handler
    handleRemoveDraft,
    handleDeleteSourceRow,
    handleAddRow,
    handleDraftAppChange,
    handleCheckboxChange,
    handleLocationChange,
    handleSubmit,
    handleRequestClose: requestPopupClose,
    handleConfirmLeave,
    handleCancel,
  } = useEditUserRole({
    userId,
    organizationId: selectedOrganizationId,
    organizationUnits,
    onClose,
    onRefresh,
  });

  useEffect(() => {
    OpenPopup("EditUserPopup");

    return () => {
      ClosePopup("EditUserPopup");
    };
  }, []);

  const isWaitingForRoleOptions = userRoleAssignments.length > 0 && roleOptions.length === 0;

  const isPopupLoading = isLoading || isLoadingOrganizationUnits || isWaitingForRoleOptions;

  const handleRequestClose = () => {
    requestPopupClose();

    if (isDirty) {
      OpenPopup("EditUserPopup");
    }
  };

  const handleCancelUnsavedChanges = () => {
    handleCancel();
    OpenPopup("EditUserPopup");
  };

  return (
    <>
      <DsPopup
        id="EditUserPopup"
        title={<DsName id={`edit-user-name-${userId}`} name={userName} />}
        size="large"
        type="standard"
        position="center"
        onClose={handleRequestClose}
      >
        <div className={style.editContainer}>
          <p>{`userId:${userId}`}</p>
          <div className={style.editContent}>
            {isPopupLoading ? (
              <Loader type="trail" isPageLoader label="Loading..." className={style.loader} />
            ) : (
              <EditUserRoleTable
                userId={userId}
                appRows={appRows}
                roleApps={roleApps}
                roleOptions={roleOptions}
                organizationUnits={organizationUnits}
                locationsByRoleId={locationsByRoleId}
                draftLocationsByRowId={draftLocationsByRowId}
                assignmentFlags={assignmentFlags}
                organizationUnitOptions={allLocationOptions}
                onLocationChange={handleLocationChange}
                onCheckboxChange={handleCheckboxChange}
                onAddRow={handleAddRow}
                onDraftAppChange={handleDraftAppChange}
                onRemoveDraft={handleRemoveDraft}
                onDeleteSourceRow={handleDeleteSourceRow}
                isSaving={isSaving}
              />
            )}
          </div>

          {!isPopupLoading && (
            <div className={style.submitWrapper}>
              <DsButton
                id="SubmitOrganizationUnits"
                label={isSaving ? "Saving..." : "Submit"}
                buttonSize="btnMedium"
                buttonColor="btnPrimary"
                buttonViewStyle="btnContained"
                disable={isSaving || !isDirty || changedRoleIds.size === 0}
                onClick={handleSubmit}
              />
            </div>
          )}
        </div>
      </DsPopup>
      {showUnsavedPopup && (
        <ConfirmationPopup
          POPUP_ID="editConfirmationPopup"
          isOpen={showUnsavedPopup}
          onLeave={handleConfirmLeave}
          onCancel={handleCancelUnsavedChanges}
        />
      )}
    </>
  );
};

export default React.memo(EditUserRolePopup);
