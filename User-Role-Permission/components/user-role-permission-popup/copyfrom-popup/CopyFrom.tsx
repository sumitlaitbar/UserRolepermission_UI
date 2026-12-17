"use client";
import React from "react";

import { useEffect } from "react";

import styles from "./CopyFrom.module.css";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import DsSingleSelect from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import useCopyFrom from "@/User-Role-Permission/hooks/user-role-permission-popup/copyfrom-popup/useCopyFrom";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
import { showToaster } from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "@/User-Role-Permission/constants/toaster";


interface CopyFromPopupProps {
  onClose: () => void;
  onRefresh: () => void;
  isOpen: boolean;
}

const CopyFrom: React.FC<CopyFromPopupProps> = ({ onClose, isOpen, onRefresh }) => {
  const selectedOrganizationId = useOrganizationId();

  const {
    copyFromUserOption,
    selectedCopyFromUsers,
    copyToUserOption,
    selectedCopyToUsers,
    setSelectedCopyFromUsers,
    setSelectedCopyToUsers,
    fetchAllUsers,
    handleCopyFromSearch,
    handleCopyToSearch,
    handleCopy,
    handlePopupClose,
    isCopying,
  } = useCopyFrom(selectedOrganizationId, onClose);

  useEffect(() => {
    if (!isOpen) return;

    fetchAllUsers();

    OpenPopup("copyfrompopup");

    return () => {
      ClosePopup("copyfrompopup");
    };
  }, [isOpen, fetchAllUsers]);

  const handleCopyClick = async () => {
    const success = await handleCopy();

    if (success) {
      await onRefresh();
      handlePopupClose();

      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: "User Role Permissions Copied successfully.",
        type: "success",
        position: "top",
        duration: 3000,
      });
    } else {
      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: "Failed to Copy Permissions",
        type: "error",
        position: "top",
        duration: 3000,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <DsPopup
      id="copyfrompopup"
      title="Copy"
      size="auto"
      position="center"
      type="standard"
      className={styles.copyFromPopup}
      onClose={handlePopupClose}
    >
      <div className={styles.copyfromcontainer}>
        <div className={styles.singleSelectWrapper}>
          {/* FROM USER */}
          <div className={styles.singleselectField}>
            <label className={styles.copySingleSelectLabel}>From</label>

            <DsSingleSelect
              id="copyfromuser"
              placeholder="Select User"
              isRequired={true}
              isTypeSearchable={true}
              options={copyFromUserOption}
              selectedOption={selectedCopyFromUsers}
              setSelectOption={setSelectedCopyFromUsers}
              onChange={handleCopyFromSearch}
            />
          </div>

          {/* TO USER */}
          <div className={styles.singleselectField}>
            <label className={styles.copySingleSelectLabel}>To</label>

            <DsSingleSelect
              id="copytouser"
              placeholder="Select User"
              isRequired={true}
              isTypeSearchable={true}
              options={copyToUserOption}
              selectedOption={selectedCopyToUsers}
              setSelectOption={setSelectedCopyToUsers}
              onChange={handleCopyToSearch}
              disable={!selectedCopyFromUsers?.value}
            />
          </div>
        </div>

        <div className={styles.SubmitbtnWrapper}>
          <DsButton
            id="copyBtn"
            label="Submit"
            buttonSize="btnMedium"
            buttonColor="btnPrimary"
            buttonViewStyle="btnContained"
            className={styles.copySubmitButton}
            disable={
              !selectedCopyFromUsers ||
              !selectedCopyToUsers ||
              selectedCopyFromUsers.value === selectedCopyToUsers.value ||
              isCopying
            }
            onClick={handleCopyClick}
          />
        </div>
      </div>
    </DsPopup>
  );
};

export default React.memo(CopyFrom);
