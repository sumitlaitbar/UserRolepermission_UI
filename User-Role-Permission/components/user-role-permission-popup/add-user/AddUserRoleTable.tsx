"use client";

import { useMemo } from "react";
import styles from "./AddUserRoleTable.module.css";
import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";
import IconFactory from "@/lib/Elements/IconComponent";
import { TableProvider } from "@/lib/Elements/DsComponents/DsTableNew/TableProvider";
import Table from "@/lib/Elements/DsComponents/DsTableNew/Table";
import { TableColumn } from "@/lib/Elements/DsComponents/DsTableNew/types";
import {
  AddUserRoleTableRow,
  AssignmentRow,
} from "@/User-Role-Permission/types/add-user/addUserRole.types";
import React from "react";

interface AddUserRoleTableProps {
  rows: AssignmentRow[];
  appOptions: DsSelectOption[];
  unitOptions: DsSelectOption[];
  isAppDisabled: boolean;
  isUnitDisabled: boolean;
  onAppChange: (rowId: number, selectedApp: DsSelectOption | undefined) => void;
  onUnitsChange: (rowId: number, selectedUnits: DsSelectOption[]) => void;
  onAddRow: (rowId: number) => void;
  onRemoveRow: (rowId: number) => void;
  onEditRow: (rowId: number) => void;
}

const AddUserRoleTable = ({
  rows,
  appOptions,
  unitOptions,
  isAppDisabled,
  isUnitDisabled,
  onAppChange,
  onUnitsChange,
  onAddRow,
  onRemoveRow,
  onEditRow,
}: AddUserRoleTableProps) => {
  const tableRows: AddUserRoleTableRow[] = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        rowId: row.id,
      })),
    [rows]
  );

  // Do not allow removal of the last remaining row.
  const canRemove = rows.length > 1;

  const columns: TableColumn[] = [
    {
      id: "app",
      header: "App",
      accessor: "selectedApp",
      className: styles.appColumn,

      cellRenderer: (_value, row) => (
        <div className={styles.selectCell}>
          <DsSingleSelect
            id={`AddApp-${row.id}`}
            placeholder="Select App"
            isTypeSearchable={true}
            options={appOptions.filter((option) => {
              const isSelectedInAnotherRow = rows.some(
                (otherRow) =>
                  otherRow.id !== row.id &&
                  String(otherRow.selectedApp?.value) === String(option.value)
              );

              return (
                !isSelectedInAnotherRow || String(row.selectedApp?.value) === String(option.value)
              );
            })}
            selectedOption={row.selectedApp ?? undefined}
            setSelectOption={(selectedApp) => onAppChange(row.id, selectedApp)}
            disable={isAppDisabled}
          />
        </div>
      ),
    },
    {
      id: "organizationUnit",
      header: "Location",
      accessor: "selectedUnits",
      className: styles.locationColumn,

      cellRenderer: (_value, row) => (
        <div className={styles.locationSelectCell}>
          <div className={styles.locationSelect}>
            <DsMultiSelect
              id={`AddOrganizationUnit-${row.id}`}
              placeholder="Select Location"
              isTypeSearchable={true}
              isOptionMultiLine={true}
              options={unitOptions}
              selectedOptions={row.selectedUnits}
              setSelectOptions={(selectedUnits) => onUnitsChange(row.id, selectedUnits)}
              disable={isUnitDisabled}
            />
          </div>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Action",
      accessor: "id",
      className: styles.actionColumn,

      cellRenderer: (_value, row) => (
        <div className={styles.assignmentActions}>
          <button
            type="button"
            className={styles.editIcon}
            aria-label={`Edit row ${row.id}`}
            title="Edit locations"
            onClick={() => onEditRow(row.id)}
            disabled={!row.selectedApp || row.selectedUnits.length === 0}
          >
            <IconFactory name="edit" />
          </button>

          <button
            type="button"
            className={styles.addIcon}
            aria-label={`Add row after row ${row.id}`}
            title="Add row"
            onClick={() => onAddRow(row.id)}
            disabled={!row.selectedApp || row.selectedUnits.length === 0}
          >
            <IconFactory name="add" />
          </button>

          <button
            type="button"
            className={styles.removeIcon}
            aria-label={`Remove row ${row.id}`}
            title="Remove row"
            onClick={() => onRemoveRow(row.id)}
            disabled={!canRemove}
          >
            <IconFactory name="trash" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.assignmentTable}>
      <TableProvider
        data={tableRows}
        columns={columns}
        isSelectable={false}
        tableStyle={{ width: "100%" }}
        isScrollable={true}
      >
        <Table />
      </TableProvider>
    </div>
  );
};

export default React.memo(AddUserRoleTable);
