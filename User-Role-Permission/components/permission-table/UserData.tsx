"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getAllusers,
  getUserRolesByUsers,
} from "@/User-Role-Permission/services/permission-table/UserDataService";

import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";

import EditUserRolePopup from "../user-role-permission-popup/edit-user/EditUserRolePopup";

import Loader from "@/lib/Elements/DsComponents/DsLoader/loader";
import TableData from "./Table";
import { UserTableRow } from "@/User-Role-Permission/types/type";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";

// eslint-disable-next-line max-lines-per-function
const UserData = () => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const {
    users,
    selectedOrganization,
    selectedRoles,
    selectedApps,
    page,
    pageSize,
    totalCount,
    isLoading,
    selectedEditUserId,
    organizationUnits,
    searchedUsers,
  } = context;

  const {
    setUsers,
    setPage,
    setPageSize,
    setTotalCount,
    setIsLoading,
    setSelectedEditUserId,
    setOrganizationUnits,
    setSearchedUsers,
  } = ActionContext;

  const filteredUsers = useMemo(() => {
    const term = searchedUsers.trim().toLowerCase();

    if (!term) return users;

    return users.filter((user) => {
      const fullName = [user.firstName, user.middleName, user.lastName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const displayName = user.displayName?.trim().toLowerCase() ?? "";
      const domainId = user.domainId?.toLowerCase() ?? "";

      return (
        displayName.includes(term) ||
        fullName.includes(term) ||
        domainId.includes(term) ||
        String(user.personId).includes(term)
      );
    });
  }, [users, searchedUsers]);

  // Store user-to-organization-unit assignments.
  const [userAssignments, setUserAssignments] = useState<
    { userId: number; organizationUnitId: number }[]
  >([]);

  // Track which organization the loaded units belong to.
  const [unitsOrganizationId, setUnitsOrganizationId] = useState<number | null>(null);
  const [isLoadingOrganizationUnits, setIsLoadingOrganizationUnits] = useState(false);

  // Get the single selected organization ID.
  const organizationId = useOrganizationId();

  // Handle Edit icon click.
  const handleEditUser = (userId: number) => {
    console.log("PARENT RECEIVED USER ID:", userId);
    setSelectedEditUserId(userId);
  };

  // Handle popup close.
  const handleCloseEditPopup = () => {
    setSelectedEditUserId(null);
  };

  // Get selected user's details.
  const selectedUser = (users ?? []).find((user) => user.personId === selectedEditUserId);

  const selectedUserName = selectedUser
    ? [selectedUser.firstName, selectedUser.middleName, selectedUser.lastName]
        .map((name) => name?.trim())
        .filter(Boolean)
        .join(" ")
    : "";

  // Reset pagination when filters change.
  useEffect(() => {
    setPage(1);
  }, [selectedOrganization, selectedRoles, selectedApps, setPage]);

  // Fetch organization units for the selected organization only.
  useEffect(() => {
    let isMounted = true;

    const fetchOrganizationUnits = async () => {
      setIsLoadingOrganizationUnits(true);

      // Clear previous organization's data.
      setUnitsOrganizationId(null);
      setOrganizationUnits([]);
      setUserAssignments([]);

      if (!organizationId) {
        setIsLoadingOrganizationUnits(false);
        return;
      }

      try {
        console.log("Selected Organization ID:", organizationId);

        const units = await getOrganizationUnit(organizationId);

        if (!isMounted) return;

        console.log("   :", units);

        setOrganizationUnits(units);
        setUnitsOrganizationId(organizationId);
      } catch (error) {
        console.error("Error fetching Organization Units:", error);

        if (isMounted) {
          setOrganizationUnits([]);
          setUnitsOrganizationId(null);
        }
      } finally {
        if (isMounted) {
          setIsLoadingOrganizationUnits(false);
        }
      }
    };

    fetchOrganizationUnits();

    return () => {
      isMounted = false;
    };
  }, [organizationId, setOrganizationUnits]);

  // Fetch users using organization, role and app filters.
  useEffect(() => {
    let isMounted = true;

    const fetchUsers = async () => {
      try {
        setIsLoading(true);

        const roleIds = selectedRoles.flatMap((role) =>
          String(role.value).split(",").filter(Boolean)
        );

        const appIds = selectedApps.flatMap((app) =>
          String(app.value)
            .split(",")
            .filter(Boolean)
            .map((value) => value.split("-")[0])
        );

        console.log("Selected Organization ID:", organizationId);
        console.log("Selected Role IDs:", roleIds);
        console.log("Selected App IDs:", appIds);

        const response = await getAllusers({
          organizationId: organizationId ? String(organizationId) : undefined,
          roleIds,
          appIds,
          pageNumber: page,
          pageSize,
        });

        const fetchedUsers = response.items ?? [];

        // Temporary debug log.
        const duplicateUsers = fetchedUsers.filter(
          (user, index, self) => self.findIndex((item) => item.personId === user.personId) !== index
        );

        console.log("Duplicate users:", duplicateUsers);

        console.log("API Pagination:", {
          itemsLength: response.items?.length,
          totalCount: response.totalCount,
          pageNumber: response.pageNumber,
          pageSize: response.pageSize,
          totalPages: response.totalPages,
        });

        if (isMounted) {
          setUsers(fetchedUsers);
          setTotalCount(response.totalCount ?? 0);
        }
      } catch (error) {
        console.error("Error fetching users:", error);

        if (isMounted) {
          setUsers([]);
          setTotalCount(0);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchUsers();

    return () => {
      isMounted = false;
    };
  }, [
    organizationId,
    selectedRoles,
    selectedApps,
    page,
    pageSize,
    setUsers,
    setTotalCount,
    setIsLoading,
  ]);

  // Fetch assignments for users on the current page.
  // Wait until organization units for the selected organization are loaded.
  useEffect(() => {
    let isMounted = true;

    const fetchUserAssignments = async () => {
      setUserAssignments([]);

      const currentUsers = users ?? [];
      const currentUnits = organizationUnits ?? [];

      if (
        !organizationId ||
        unitsOrganizationId !== organizationId ||
        currentUsers.length === 0 ||
        currentUnits.length === 0
      ) {
        return;
      }

      try {
        const userIds = currentUsers
          .map((user) => Number(user.personId))
          .filter((id) => isFinite(id) && id > 0);

        const organizationUnitIds = currentUnits
          .map((unit) => Number(unit.organizationUnitId))
          .filter((id) => isFinite(id) && id > 0);

        if (userIds.length === 0 || organizationUnitIds.length === 0) {
          return;
        }

        const response = await getUserRolesByUsers(userIds, organizationUnitIds);

        const assignments = Array.isArray(response)
          ? response
          : (response?.data ?? response?.items ?? []);

        if (isMounted) {
          setUserAssignments(assignments);
        }
      } catch (error) {
        console.error("Error fetching user assignments:", error);

        if (isMounted) {
          setUserAssignments([]);
        }
      }
    };

    fetchUserAssignments();

    return () => {
      isMounted = false;
    };
  }, [organizationId, unitsOrganizationId, users, organizationUnits]);

  // Convert API users into table rows.
  const tableData: UserTableRow[] = useMemo(() => {
    return (filteredUsers ?? []).flatMap((user) => {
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
        const unitName = unit.organizationUnitName?.trim() || "-";
        const unitType = unit.organizationUnitType?.trim() || "-";
        const subType = unit.organizationUnitSubType?.trim() || "-";

        return `${unitName} - ${unitType} (${subType})`;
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
  }, [filteredUsers, organizationUnits, userAssignments]);

  return (
    <>
      {isLoading ? (
        <Loader type="trail" label="Loading..." isPageLoader />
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
        />
      )}
    </>
  );
};

export default UserData;
