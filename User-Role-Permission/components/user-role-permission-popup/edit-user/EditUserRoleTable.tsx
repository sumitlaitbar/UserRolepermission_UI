"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";
import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import IconFactory from "@/lib/Elements/IconComponent";

import { OrganizationUnit, RoleAppResponse } from "@/User-Role-Permission/types/type";

import { TableProvider } from "@/lib/Elements/DsComponents/DsTableNew/TableProvider";
import { TableColumn, TableRowData } from "@/lib/Elements/DsComponents/DsTableNew/types";
import Table from "@/lib/Elements/DsComponents/DsTableNew/Table";

import styles from "./EditUserRoleTable.module.css";
import CheckBoxPopup from "./CheckBoxPopup";
import { ClosePopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
import { closeContext } from "@/lib/Elements/DsComponents/DsContextHolder";

export interface EditableAppRow extends TableRowData {
  rowId: string;
  roleId: number | null;
  roleName: string;
  appId: number | null;
  appName: string;
  isDraft: boolean;
  sourceRowId?: string;
}

export interface AssignmentFlags {
  [key: string]: {
    isDefault: boolean;
    isProfileVisible: boolean;
  };
}

interface EditUserRoleTableProps {
  userId: number;

  appRows: EditableAppRow[];
  roleApps: RoleAppResponse[];
  roleOptions: DsSelectOption[];

  organizationUnits: OrganizationUnit[];

  locationsByRoleId: Record<number, DsSelectOption[]>;
  draftLocationsByRowId: Record<string, DsSelectOption[]>;

  assignmentFlags: AssignmentFlags;
  organizationUnitOptions: DsSelectOption[];

  onLocationChange: (
    rowId: string,
    roleId: number | null,
    isDraft: boolean,
    options: DsSelectOption[]
  ) => void;

  onCheckboxChange: (
    roleId: number,
    organizationUnitId: string,
    field: "isDefault" | "isProfileVisible",
    value: boolean
  ) => void;

  onAddRow: (sourceRowId: string) => void;

  onDraftAppChange: (draftRowId: string, option: DsSelectOption | undefined) => void;

  onRemoveDraft: (rowId: string) => void;
}

const normalizeRoleName = (value: string | undefined): string => (value ?? "").trim().toLowerCase();

const appOptionValue = (app: RoleAppResponse): string =>
  `${Number(app.roleId)}:${Number(app.appId)}`;

export const getEffectiveRoleId = (
  row: EditableAppRow,
  appRows: EditableAppRow[]
): number | null => {
  let currentRow = row;

  while (currentRow.roleId === null && currentRow.sourceRowId) {
    const sourceRow = appRows.find((item) => item.rowId === currentRow.sourceRowId);

    if (!sourceRow) {
      return null;
    }

    currentRow = sourceRow;
  }

  return currentRow.roleId;
};

const EditUserRoleTable = ({
  userId,
  appRows,
  roleApps,
  roleOptions,
  organizationUnits,
  locationsByRoleId,
  draftLocationsByRowId,
  assignmentFlags,
  organizationUnitOptions,
  onLocationChange,
  onCheckboxChange,
  onAddRow,
  onDraftAppChange,
  onRemoveDraft,
}: EditUserRoleTableProps): React.ReactElement => {
  const [editingRow, setEditingRow] = useState<EditableAppRow | null>(null);
  const roleCardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOuterScroll = (event: Event) => {
      const scrollContainer = roleCardsRef.current?.parentElement;
      const target = event.target;

      if (!(target instanceof Node) || !scrollContainer?.contains(target)) {
        return;
      }

      appRows.forEach((row) => {
        closeContext(`app-${userId}-${row.rowId}Options`);
        closeContext(`location-${userId}-${row.rowId}Options`);
        closeContext(`location-${userId}-${row.rowId}remainingoption`);
      });
    };

    window.addEventListener("scroll", handleOuterScroll, true);

    return () => {
      window.removeEventListener("scroll", handleOuterScroll, true);
    };
  }, [appRows, userId]);

  // --------------------------------------------------
  // GET ALL ACTUAL ROLE IDS FOR A ROLE NAME
  // --------------------------------------------------

  const getRoleIdsByName = (roleName: string): number[] => {
    const normalizedName = normalizeRoleName(roleName);

    return [
      ...new Set(
        roleOptions
          .filter((option) => normalizeRoleName(option.label) === normalizedName)
          .flatMap((option) =>
            String(option.value)
              .split(",")
              .map((value) => Number(value.trim()))
              .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
          )
      ),
    ];
  };

  // --------------------------------------------------
  // GROUP APPLICATION ROWS BY DISPLAY ROLE NAME
  // --------------------------------------------------

  const roleTables = useMemo(() => {
    const groups = new Map<
      string,
      {
        groupKey: string;
        roleName: string;
        rows: EditableAppRow[];
      }
    >();

    appRows.forEach((row) => {
      const sourceRow = row.sourceRowId
        ? appRows.find((item) => item.rowId === row.sourceRowId)
        : undefined;

      const actualRoleId = row.roleId ?? sourceRow?.roleId;

      if (actualRoleId === null || actualRoleId === undefined) {
        return;
      }

      const roleId = Number(actualRoleId);

      if (!Number.isFinite(roleId) || roleId <= 0) {
        return;
      }

      const displayRoleName = (row.roleName || sourceRow?.roleName || "").trim();

      if (!displayRoleName) {
        return;
      }

      const groupKey = normalizeRoleName(displayRoleName);

      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          groupKey,
          roleName: displayRoleName,
          rows: [],
        });
      }

      groups.get(groupKey)!.rows.push(row);
    });

    return Array.from(groups.values());
  }, [appRows]);

  // --------------------------------------------------
  // GET AVAILABLE APPS FOR A DRAFT ROW
  // --------------------------------------------------

  const getAppOptions = (
    row: EditableAppRow,
    excludedRowId: string | null = row.rowId
  ): DsSelectOption[] => {
    const sourceRow = row.sourceRowId
      ? appRows.find((item) => item.rowId === row.sourceRowId)
      : row;

    if (!sourceRow) return [];

    const allowedRoleIds = new Set(getRoleIdsByName(sourceRow.roleName));

    const existingAppKeys = new Set(
      appRows
        .filter(
          (item) => item.roleId !== null && item.appId !== null && item.rowId !== excludedRowId
        )
        .map((item) => `${item.roleId}:${item.appId}`)
    );

    const uniqueApps = new Map<string, RoleAppResponse>();

    roleApps.forEach((app) => {
      const roleId = Number(app.roleId);
      const appId = Number(app.appId);
      const key = `${roleId}:${appId}`;

      if (!allowedRoleIds.has(roleId)) return;
      if (existingAppKeys.has(key)) return;

      uniqueApps.set(key, app);
    });

    return Array.from(uniqueApps.values()).map((app) => ({
      value: appOptionValue(app),
      label: app.appName,
    }));
  };

  // --------------------------------------------------
  // TABLE COLUMNS
  // --------------------------------------------------

  const columns: TableColumn[] = [
    {
      id: "app",
      header: "App",
      accessor: "appName",
      className: styles.appColumn,

      cellRenderer: (_value, row) => {
        const current = row as EditableAppRow;

        const selected =
          current.roleId === null || current.appId === null
            ? undefined
            : roleApps.find(
                (app) =>
                  Number(app.roleId) === Number(current.roleId) &&
                  Number(app.appId) === Number(current.appId)
              );

        const selectedOption = selected
          ? {
              value: appOptionValue(selected),
              label: selected.appName,
            }
          : undefined;

        // Calculate the actual options array here.
        const appOptions = current.isDraft
          ? getAppOptions(current)
          : selectedOption
            ? [selectedOption]
            : [];

        return (
          <DsSingleSelect
            key={`app-${userId}-${current.rowId}`}
            id={`app-${userId}-${current.rowId}`}
            options={appOptions}
            selectedOption={selectedOption}
            placeholder="Select App"
            // label=""
            setSelectOption={(option) => onDraftAppChange(current.rowId, option)}
          />
        );
      },
    },

    {
      id: "location",
      header: "Location",
      accessor: "roleName",
      className: styles.locationColumn,

      cellRenderer: (_value, row) => {
        const current = row as EditableAppRow;

        const selectedLocations = current.isDraft
          ? (draftLocationsByRowId[current.rowId] ?? [])
          : current.roleId === null
            ? []
            : (locationsByRoleId[current.roleId] ?? []);

        return (
          <DsMultiSelect
            id={`location-${userId}-${current.rowId}`}
            options={organizationUnitOptions}
            selectedOptions={selectedLocations}
            setSelectOptions={(options) =>
              onLocationChange(current.rowId, current.roleId, current.isDraft, options)
            }
            placeholder="Select Location"
            isOptionMultiLine={true}
            isTypeSearchable={true}
          />
        );
      },
    },

    {
      id: "action",
      header: "Action",
      accessor: "rowId",
      className: styles.actionColumn,

      cellRenderer: (_value, row) => {
        const current = row as EditableAppRow;
        const hasAvailableApps = getAppOptions(current, null).length > 0;
        const canEdit = !current.isDraft || (current.roleId !== null && current.appId !== null);
        let addButtonTitle = "No more apps available";

        if (current.isDraft) {
          addButtonTitle = "Cannot add from a draft row";
        } else if (hasAvailableApps) {
          addButtonTitle = "Add";
        }

        return (
          <div className={styles.tableActions}>
            <button
              type="button"
              title={canEdit ? "Edit" : "Select an app before editing"}
              aria-label={`Edit ${current.appName || "application"}`}
              disabled={!canEdit}
              onClick={() => {
                const roleId = getEffectiveRoleId(current, appRows);

                setEditingRow(roleId === null ? current : { ...current, roleId });
              }}
            >
              <IconFactory name="edit" />
            </button>

            <button
              type="button"
              title={addButtonTitle}
              aria-label={`Add application after ${current.appName || "draft"}`}
              disabled={current.isDraft || !hasAvailableApps}
              onClick={() => onAddRow(current.rowId)}
            >
              <IconFactory name="add" />
            </button>

            <button
              type="button"
              title="Delete"
              aria-label={`Delete ${current.appName || "draft"}`}
              disabled={!current.isDraft}
              onClick={() => {
                if (current.isDraft) {
                  onRemoveDraft(current.rowId);
                }
              }}
            >
              <IconFactory name="trash" />
            </button>
          </div>
        );
      },
    },
  ];

  // --------------------------------------------------
  // LOCATIONS FOR EDIT POPUP
  // --------------------------------------------------

  const editingLocations = !editingRow
    ? []
    : editingRow.isDraft
      ? (draftLocationsByRowId[editingRow.rowId] ?? [])
      : editingRow.roleId === null
        ? []
        : (locationsByRoleId[editingRow.roleId] ?? []);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <>
      <div ref={roleCardsRef} className={styles.roleCards}>
        {roleTables.map((group) => (
          <section className={styles.roleCard} key={`role-${userId}-${group.groupKey}`}>
            <header className={styles.cardheader}>
              <h3>{group.roleName}</h3>
            </header>

            <main className={styles.maincard}>
              <TableProvider
                key={`table-role-${userId}-${group.groupKey}-${group.rows.length}`}
                data={group.rows}
                columns={columns}
                isSelectable={false}
                tableStyle={{ width: "100%" }}
                isScrollable={true}
              >
                <Table />
              </TableProvider>
            </main>
          </section>
        ))}
      </div>

      <CheckBoxPopup
        row={editingRow}
        organizationUnits={organizationUnits}
        locations={editingLocations}
        assignmentFlags={assignmentFlags}
        onCheckboxChange={onCheckboxChange}
        onClose={() => {
          ClosePopup("EditUserRoleDetailsPopup");
          setEditingRow(null);
        }}
      />
    </>
  );
};

export default EditUserRoleTable;
