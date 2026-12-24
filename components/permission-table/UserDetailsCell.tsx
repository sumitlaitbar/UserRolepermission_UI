"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  closeAllContext,
  closeContext,
  ContextMenu,
  displayContext,
} from "@/lib/Elements/DsComponents/DsContextHolder";

import styles from "./PermissionTable.module.css";
import React from "react";

const POPUP_OPEN_DELAY_MS = 350;
const POPUP_CLOSE_DELAY_MS = 150;

interface UserDetailsCellProps {
  rowId: string | number | undefined;
  displayName: string;
  fullName: string;
  employeeId?: string | null;
  mailId?: string | null;
  subdivisionCode?: string | null;
  departmentName?: string | null;
}

const UserDetailsCell = ({
  rowId,
  displayName,
  fullName,
  employeeId,
  mailId,
  subdivisionCode,
  departmentName,
}: UserDetailsCellProps) => {
  const contextId = `userDetails_${rowId}`;
  const triggerRef = useRef<HTMLSpanElement>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPopupOpen = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const cancelPopupClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const schedulePopupClose = useCallback(() => {
    cancelPopupClose();
    closeTimerRef.current = setTimeout(() => closeContext(contextId), POPUP_CLOSE_DELAY_MS);
  }, [cancelPopupClose, contextId]);

  useEffect(
    () => () => {
      cancelPopupOpen();
      cancelPopupClose();
      closeContext(contextId);
    },
    [cancelPopupClose, cancelPopupOpen, contextId]
  );

  const openDetails = useCallback(() => {
    if (!triggerRef.current) return;

    cancelPopupOpen();
    cancelPopupClose();
    closeAllContext();
    displayContext(
      undefined,
      contextId,
      "vertical",
      "left",
      "260px",
      undefined,
      triggerRef.current
    );
  }, [cancelPopupClose, cancelPopupOpen, contextId]);

  const schedulePopupOpen = useCallback(() => {
    cancelPopupOpen();
    cancelPopupClose();
    openTimerRef.current = setTimeout(() => {
      openTimerRef.current = null;
      openDetails();
    }, POPUP_OPEN_DELAY_MS);
  }, [cancelPopupClose, cancelPopupOpen, openDetails]);

  const handleMouseLeave = useCallback(() => {
    cancelPopupOpen();
    schedulePopupClose();
  }, [cancelPopupOpen, schedulePopupClose]);

  const detailsContent = useMemo(
    () => (
      <div
        className={styles.userDetailsCard}
        role="tooltip"
        onMouseEnter={cancelPopupClose}
        onMouseLeave={() => closeContext(contextId)}
      >
        <div className={styles.userDetailsName}>
          {fullName}
          {employeeId?.trim() ? ` (${employeeId.trim()})` : ""}
        </div>
        <span>
          {mailId} {subdivisionCode?.trim() ? `(${subdivisionCode})` : ""}
        </span>
        <span>{departmentName}</span>
      </div>
    ),
    [cancelPopupClose, contextId, employeeId, fullName, mailId]
  );

  return (
    <>
      <span
        ref={triggerRef}
        tabIndex={0}
        aria-describedby={contextId}
        onMouseEnter={schedulePopupOpen}
        onMouseLeave={handleMouseLeave}
        onFocus={openDetails}
        onBlur={schedulePopupClose}
        aria-label={fullName}
      >
        {displayName}
      </span>
      <ContextMenu
        id={contextId}
        showArrow={false}
        className={styles.userDetailsContextMenu}
        content={detailsContent}
      />
    </>
  );
};

export default React.memo(UserDetailsCell);
