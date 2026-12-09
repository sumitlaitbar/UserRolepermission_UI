"use client";

import { useMemo } from "react";

import styles from "./Table.module.css";
import OrganizationUnitCell from "./OrganizationUnitCell";
import UserDetailsCell from "./UserDetailsCell";
import { TableColumn } from "@/lib/Elements/DsComponents/DsTableNew/types";
import IconFactory from "@/lib/Elements/IconComponent";
import { TableProvider } from "@/lib/Elements/DsComponents/DsTableNew/TableProvider";
import Table from "@/lib/Elements/DsComponents/DsTableNew/Table";
import Pagination from "@/lib/Elements/DsComponents/DsTableNew/Pagination";
import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import React from "react";
import { UserTableRow } from "@/User-Role-Permission/types/type";

export interface TableComponentProps {
  data: UserTableRow[];
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onEdit: (userId: number) => void;
}
const TableData = ({
  data,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  onEdit,
}: TableComponentProps) => {
  const { context } = useUserRolePermissionContext();
  const { selectedOrganization } = context;

  const isOrganizationSelected = Boolean(selectedOrganization?.value);

  const columns: TableColumn[] = useMemo(
    () => [
      {
        id: "user",
        header: "User",
        accessor: "user",
        className: styles.userColumn,
        cellRenderer: (_value, row) => {
          let legacyInfo: {
            subdivisionCode?: string | null;
            departmentName?: string | null;
          } = {};

          try {
            legacyInfo = row.userDetails?.legacyInfo ? JSON.parse(row.userDetails.legacyInfo) : {};
          } catch {
            legacyInfo = {};
          }

          return (
            <UserDetailsCell
              rowId={row.rowId}
              displayName={row.user}
              fullName={row.fullName}
              employeeId={row.userDetails?.pLegacyInfo?.employeeId}
              mailId={row.userDetails?.pLegacyInfo?.officialMailId}
              subdivisionCode={legacyInfo.subdivisionCode}
              departmentName={legacyInfo.departmentName}
            />
          );
        },
      },
      {
        id: "organizationUnit",
        header: "Organization Unit",
        accessor: "organizationUnits",
        className: styles.organizationUnitColumn,

        cellRenderer: (value, row) => {
          const units = Array.isArray(value) ? (value as string[]) : [];

          return <OrganizationUnitCell rowId={row.rowId} units={units} />;
        },
      },
      {
        id: "action",
        header: "Action",
        accessor: "rowId",
        className: styles.ActionColumn,

        cellRenderer: (_value, row) => {
          const hasAssignedLocations =
            Array.isArray(row.organizationUnits) && row.organizationUnits.length > 0;
          const isEditDisabled = !hasAssignedLocations;
          let editTitle = "User has no assigned locations";
          if (hasAssignedLocations) {
            editTitle = "Edit";
          }

          return (
            <button
              type="button"
              className={styles.editIcon}
              title={editTitle}
              aria-label="Edit user role permissions"
              disabled={isEditDisabled}
              onClick={() => {
                if (row.rowId !== undefined && row.rowId !== null) {
                  onEdit(Number(row.rowId));
                }
              }}
            >
              <IconFactory name="edit" />
            </button>
          );
        },
      },
    ],
    [isOrganizationSelected, onEdit]
  );

  return (
    <div className={styles.tableComponent}>
      <TableProvider
        data={Array.isArray(data) ? data : []}
        columns={columns}
        isScrollable={true}
        isSelectable={false}
        pagination={{
          page,
          pageSize,
          totalCount,
          onPageChange,
          onPageSizeChange,
        }}
      >
        <Table />

        <div className={styles.paginationFooter}>
          <Pagination />
        </div>
      </TableProvider>
    </div>
  );
};

export default React.memo(TableData);
