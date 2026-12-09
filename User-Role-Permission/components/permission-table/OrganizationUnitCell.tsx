"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import styles from "./Table.module.css";
import {
  closeAllContext,
  closeContext,
  ContextMenu,
  displayContext,
} from "@/lib/Elements/DsComponents/DsContextHolder";

interface OrganizationUnitCellProps {
  rowId: number | string | undefined;
  units: string[];
}

const OrganizationUnitCell: React.FC<OrganizationUnitCellProps> = ({ rowId, units }) => {
  const contextId = `organizationUnits_${rowId}_remaining`;

  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hiddenUnits = useMemo(() => units.slice(1), [units]);

  const cancelPopupClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const schedulePopupClose = useCallback(() => {
    cancelPopupClose();
    closeTimerRef.current = setTimeout(() => closeContext(contextId), 150);
  }, [cancelPopupClose, contextId]);

  useEffect(
    () => () => {
      cancelPopupClose();
      closeContext(contextId);
    },
    [cancelPopupClose, contextId]
  );

  // Remaining units popup content.
  const remainingContent = useMemo(
    () => (
      <div
        className={styles.moreUnitsList}
        onMouseEnter={cancelPopupClose}
        onMouseLeave={() => closeContext(contextId)}
      >
        {hiddenUnits.map((unit, index) => (
          <div key={`${unit}-${index}`} className={styles.moreUnitsItem}>
            {unit}
          </div>
        ))}
      </div>
    ),
    [hiddenUnits, cancelPopupClose, contextId]
  );

  const openRemainingUnits = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    const container = containerRef.current;

    if (!container || hiddenUnits.length === 0) return;

    cancelPopupClose();
    const width = 320;

    closeAllContext();

    displayContext(
      event,
      contextId,
      "vertical",
      "right",
      width ? `${width}px` : undefined,
      undefined,
      container
    );
  };

  return (
    <>
      <div ref={containerRef} className={styles.organizationUnitSummary}>
        {units.length === 0 ? (
          "-"
        ) : (
          <span className={styles.organizationUnitChip} title={units[0]}>
            {units[0]}
          </span>
        )}

        {hiddenUnits.length > 0 && (
          <div className={styles.moreUnitsWrapper}>
            <button
              type="button"
              className={styles.moreUnitsButton}
              onMouseEnter={openRemainingUnits}
              onMouseLeave={schedulePopupClose}
              onClick={openRemainingUnits}
            >
              +{hiddenUnits.length}
            </button>
          </div>
        )}
      </div>

      <ContextMenu
        id={contextId}
        showArrow={false}
        className={styles.remainingContextMenu}
        content={remainingContent}
      />
    </>
  );
};

export default React.memo(OrganizationUnitCell);
