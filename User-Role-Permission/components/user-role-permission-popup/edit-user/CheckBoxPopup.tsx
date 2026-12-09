"use client";

import React, { useEffect, useMemo, useState } from "react";

import DsCheckbox from "@/lib/Elements/DsComponents/DsCheckbox/DsCheckbox";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import { OrganizationUnit } from "@/User-Role-Permission/types/type";

import { TableProvider } from "@/lib/Elements/DsComponents/DsTableNew/TableProvider";
import { TableColumn, TableRowData } from "@/lib/Elements/DsComponents/DsTableNew/types";
import Table from "@/lib/Elements/DsComponents/DsTableNew/Table";

import type { AssignmentFlags, EditableAppRow } from "./EditUserRoleTable";

import styles from "./CheckBoxPopup.module.css";

interface LocationRow extends TableRowData {
  rowId: string;
  organizationUnitId: string;
  organizationUnitName: string;
}

interface CheckBoxPopupProps {
  row: EditableAppRow | null;
  organizationUnits: OrganizationUnit[];
  locations: DsSelectOption[];
  assignmentFlags: AssignmentFlags;
  onCheckboxChange: (
    roleId: number,
    organizationUnitId: string,
    field: "isDefault" | "isProfileVisible",
    value: boolean
  ) => void;
  onClose: () => void;
}

// Checkbox identity is RoleId + OrganizationUnitId.
const flagKey = (roleId: number, organizationUnitId: string): string =>
  `${roleId}:${organizationUnitId}`;

const hasAssignmentFlagChanges = (
  locations: LocationRow[],
  roleId: number,
  assignmentFlags: AssignmentFlags,
  draftAssignmentFlags: AssignmentFlags
): boolean =>
  locations.some((location) => {
    const key = flagKey(roleId, location.organizationUnitId);
    const original = assignmentFlags[key] ?? {
      isDefault: false,
      isProfileVisible: false,
    };
    const draft = draftAssignmentFlags[key] ?? original;

    return (
      draft.isDefault !== original.isDefault ||
      draft.isProfileVisible !== original.isProfileVisible
    );
  });

const createDraftFlagChangeHandler = (
  roleId: number,
  setDraftAssignmentFlags: React.Dispatch<React.SetStateAction<AssignmentFlags>>
) =>
  (
    organizationUnitId: string,
    field: "isDefault" | "isProfileVisible",
    value: boolean
  ): void => {
    const key = flagKey(roleId, organizationUnitId);

    setDraftAssignmentFlags((previous) => ({
      ...previous,
      [key]: {
        isDefault: previous[key]?.isDefault ?? false,
        isProfileVisible: previous[key]?.isProfileVisible ?? false,
        [field]: value,
      },
    }));
  };

const CheckBoxPopup = ({
  row,
  organizationUnits,
  locations,
  assignmentFlags,
  onCheckboxChange,
  onClose,
}: CheckBoxPopupProps): React.ReactElement | null => {
  const [draftAssignmentFlags, setDraftAssignmentFlags] = useState<AssignmentFlags>({});

  // --------------------------------------------------
  // Open and close popup
  // --------------------------------------------------

  useEffect(() => {
    if (!row) return;

    OpenPopup("EditUserRoleDetailsPopup");

    return () => {
      ClosePopup("EditUserRoleDetailsPopup");
    };
  }, [row]);

  // --------------------------------------------------
  // Build selected location rows
  // --------------------------------------------------

  const locationRows = useMemo<LocationRow[]>(() => {
    if (!row || row.roleId === null) {
      return [];
    }

    const organizationUnitNames = new Map(
      organizationUnits.map((unit) => [String(unit.organizationUnitId), unit.organizationUnitName])
    );

    const seenLocationIds = new Set<string>();

    return locations.reduce<LocationRow[]>((rows, option) => {
      const organizationUnitId = String(option.value);

      if (seenLocationIds.has(organizationUnitId)) {
        return rows;
      }

      const organizationUnitName = organizationUnitNames.get(organizationUnitId) ?? option.label;

      seenLocationIds.add(organizationUnitId);

      rows.push({
        rowId: organizationUnitId,
        organizationUnitId,
        organizationUnitName,
      });

      return rows;
    }, []);
  }, [locations, organizationUnits, row]);

  // --------------------------------------------------
  // Initialize checkbox values for this RoleId
  // --------------------------------------------------

  useEffect(() => {
    if (!row || row.roleId === null) {
      setDraftAssignmentFlags({});
      return;
    }

    const initialFlags: AssignmentFlags = {};

    locationRows.forEach((location) => {
      const key = flagKey(row.roleId as number, location.organizationUnitId);

      initialFlags[key] = assignmentFlags[key] ?? {
        isDefault: false,
        isProfileVisible: false,
      };
    });

    setDraftAssignmentFlags(initialFlags);
  }, [assignmentFlags, locationRows, row]);

  if (!row || row.roleId === null) {
    return null;
  }

  const hasChanges = hasAssignmentFlagChanges(locationRows, row.roleId, assignmentFlags, draftAssignmentFlags);

  // --------------------------------------------------
  // Change checkbox locally before Save
  // --------------------------------------------------
  const handleDraftCheckboxChange = createDraftFlagChangeHandler(row.roleId, setDraftAssignmentFlags);

  // --------------------------------------------------
  // Save changed checkbox values to parent
  // --------------------------------------------------

  const handleSave = () => {
    locationRows.forEach((location) => {
      const key = flagKey(row.roleId as number, location.organizationUnitId);

      const original = assignmentFlags[key] ?? {
        isDefault: false,
        isProfileVisible: false,
      };

      const draft = draftAssignmentFlags[key] ?? original;

      if (draft.isDefault !== original.isDefault) {
        onCheckboxChange(
          row.roleId as number,
          location.organizationUnitId,
          "isDefault",
          draft.isDefault
        );
      }

      if (draft.isProfileVisible !== original.isProfileVisible) {
        onCheckboxChange(
          row.roleId as number,
          location.organizationUnitId,
          "isProfileVisible",
          draft.isProfileVisible
        );
      }
    });

    onClose();
  };

  // --------------------------------------------------
  // Nested table columns
  // --------------------------------------------------

  const columns: TableColumn[] = [
    {
      id: "location",
      header: "Location",
      accessor: "organizationUnitName",
      className: styles.detailLocationColumn,
    },
    {
      id: "default",
      header: "IsDefault Visible",
      accessor: "organizationUnitId",
      align: "center",
      className: styles.detailCheckboxColumn,
      cellRenderer: (_value, nestedRow) => {
        const location = nestedRow as LocationRow;

        const key = flagKey(row.roleId as number, location.organizationUnitId);

        return (
          <DsCheckbox
            id={`default-${row.rowId}-${location.organizationUnitId}`}
            name={`default-${row.rowId}`}
            value={location.organizationUnitId}
            label=""
            isChecked={draftAssignmentFlags[key]?.isDefault ?? false}
            onChange={(event) =>
              handleDraftCheckboxChange(
                location.organizationUnitId,
                "isDefault",
                event.target.checked
              )
            }
          />
        );
      },
    },
    {
      id: "profileVisible",
      header: "IsProfile Visible",
      accessor: "organizationUnitId",
      align: "center",
      className: styles.detailCheckboxColumn,
      cellRenderer: (_value, nestedRow) => {
        const location = nestedRow as LocationRow;

        const key = flagKey(row.roleId as number, location.organizationUnitId);

        return (
          <DsCheckbox
            id={`profile-${row.rowId}-${location.organizationUnitId}`}
            name={`profile-${row.rowId}`}
            value={location.organizationUnitId}
            label=""
            isChecked={draftAssignmentFlags[key]?.isProfileVisible ?? false}
            onChange={(event) =>
              handleDraftCheckboxChange(
                location.organizationUnitId,
                "isProfileVisible",
                event.target.checked
              )
            }
          />
        );
      },
    },
  ];

  return (
    <DsPopup
      id="EditUserRoleDetailsPopup"
      title={`${row.roleName} - ${row.appName}`}
      size="auto"
      type="standard"
      position="center"
      className={styles.detailPopup}
      onClose={onClose}
    >
      <div className={styles.detailPopupContent}>
        <div className={styles.detailTableWrapper}>
          <TableProvider
            key={row.rowId}
            data={locationRows}
            columns={columns}
            isSelectable={false}
            tableStyle={{
              width: "100%",
              height: "100%",
            }}
            isScrollable={true}
          >
            <Table />
          </TableProvider>
        </div>

        <div className={styles.detailSaveWrapper}>
          <DsButton
            id="SaveUserRoleDetails"
            label="Save"
            buttonSize="btnMedium"
            buttonColor="btnPrimary"
            buttonViewStyle="btnContained"
            disable={!hasChanges}
            onClick={handleSave}
          />
        </div>
      </div>
    </DsPopup>
  );
};

export default CheckBoxPopup;
