"use client";

import styles from "./Userdata.module.css";
import EditUserRolePopup from "../user-role-permission-popup/edit-user/EditUserRolePopup";
import Loader from "@/lib/Elements/DsComponents/DsLoader/loader";
import TableData from "./Table";
import { UserTableRow } from "@/User-Role-Permission/types/type";
import React, { useMemo } from "react";
import useUserData from "@/User-Role-Permission/hooks/permission-table/useUserData";
import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";

const UserData = () => {
  const { context, ActionContext } = useUserRolePermissionContext();
  const { users, page, pageSize, totalCount, isLoading, selectedEditUserId, organizationUnits } =
    context;

  const { setPage, setPageSize, setRefreshKey } = ActionContext;
  const {
    // state
    userAssignments,
    isLoadingOrganizationUnits,
    //usernaame
    selectedUserName,
    // handlers
    handleEditUser,
    handleCloseEditPopup,
  } = useUserData();

  // Convert API users into table rows.
  const tableData: UserTableRow[] = useMemo(() => {
    return (users ?? []).flatMap((user) => {
      const fullName = [user.firstName, user.middleName, user.lastName]
        .map((name) => name?.trim())
        .filter(Boolean)
        .join(" ");

      const displayName =
        user.displayName?.trim() ||
        [user.firstName, user.lastName]
          .map((name) => name?.trim())
          .filter(Boolean)
          .join(" ") ||
        fullName ||
        user.domainId?.trim() ||
        String(user.personId);

      const hoverFullName = fullName || displayName;

      // Get assignments belonging to this user.
      const assignedUnitIds = new Set(
        userAssignments
          .filter((assignment) => Number(assignment.userId) === Number(user.personId))
          .map((assignment) => Number(assignment.organizationUnitId))
      );

      // Match assigned unit IDs with the selected organization's units.
      const assignedUnits = (organizationUnits ?? []).filter((unit) =>
        assignedUnitIds.has(Number(unit.organizationUnitId))
      );

      // Format assigned units.
      const assignedUnitNames = assignedUnits.map((unit) => {
        const unitName = unit.organizationUnitName?.trim() ?? " ";
        const unitType = unit.organizationUnitType?.trim() ?? " ";
        const subType = unit.organizationUnitSubType?.trim() ?? " ";

        return `${unitName} - ${unitType} ${subType ? `(${subType})` : " "}`;
      });

      return [
        {
          rowId: user.personId,
          user: displayName,
          fullName: hoverFullName,
          organizationUnits: assignedUnitNames,
          userDetails: user,
        },
      ];
    });
  }, [users, organizationUnits, userAssignments]);

  return (
    <>
      {isLoading ? (
        <Loader type="trail" label="Loading..." isPageLoader className={styles.loader} />
      ) : (
        <TableData
          data={tableData}
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          onEdit={handleEditUser}
        />
      )}

      {/* Edit User Popup */}
      {selectedEditUserId !== null && (
        <EditUserRolePopup
          userId={selectedEditUserId}
          userName={selectedUserName}
          organizationUnits={organizationUnits}
          isLoadingOrganizationUnits={isLoadingOrganizationUnits}
          onClose={handleCloseEditPopup}
          onRefresh={() => setRefreshKey((prev) => prev + 1)}
        />
      )}
    </>
  );
};

export default React.memo(UserData);
