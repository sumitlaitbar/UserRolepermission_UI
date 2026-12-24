"use client";

import { useEffect } from "react";
import DsPopup, { OpenPopup, ClosePopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
import DSButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import styles from "./ConfirmationPopup.module.css";
import React from "react";

interface UnsavedChangesPopupProps {
  isOpen: boolean;
  onCancel: () => void;
  onLeave: () => void;
  POPUP_ID: string;
}

const ConfirmationPopup = ({ isOpen, onCancel, onLeave, POPUP_ID }: UnsavedChangesPopupProps) => {
  useEffect(() => {
    if (isOpen) {
      OpenPopup(POPUP_ID);
    } else {
      ClosePopup(POPUP_ID);
    }

    return () => {
      ClosePopup(POPUP_ID);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <DsPopup id={POPUP_ID} title="Confirmation" size="small" position="top" onClose={onCancel}>
      <div className={styles.container}>
        <p>You have unsaved changes. Do you want to leave without saving?</p>
      </div>
      <div className={styles.btnContainer}>
        <DSButton id="noButton" label="No" onClick={onCancel} />

        <DSButton id="yesButton" label="Yes" onClick={onLeave} />
      </div>
    </DsPopup>
  );
};
export default React.memo(ConfirmationPopup);
