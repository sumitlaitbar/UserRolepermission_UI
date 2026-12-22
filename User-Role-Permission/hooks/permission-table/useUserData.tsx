import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";
import {
  getAllusers,
  getUserRolesByUsers,
} from "@/User-Role-Permission/services/permission-table/UserDataService";
import { useCallback, useEffect, useState } from "react";
import useOrganizationId from "../useOrganizationId";
import { getUsers } from "@/User-Role-Permission/services/search-by-user/searchUserService";
import { SEARCH_MIN_LENGTH } from "@/User-Role-Permission/constants/addUserConstant";

const useUserData = () => {
  const organizationId = useOrganizationId();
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
    refreshKey, // Access refreshKey from the context
  } = context;

  const {
    setUsers,
    setPage,
    setPageSize,
    setTotalCount,
    setIsLoading,
    setSelectedEditUserId,
    setOrganizationUnits,
    setRefreshKey,
  } = ActionContext;

  // Store user-to-organization-unit assignments.
  const [userAssignments, setUserAssignments] = useState<
    { userId: number; organizationUnitId: number }[]
  >([]);

  // Track which organization the loaded units belong to.
  const [unitsOrganizationId, setUnitsOrganizationId] = useState<number | null>(null);
  const [isLoadingOrganizationUnits, setIsLoadingOrganizationUnits] = useState(false);

  // Handle Edit icon click.
  const handleEditUser = useCallback(
    (userId: number) => {
      setSelectedEditUserId(userId);
    },
    [setSelectedEditUserId]
  );
  // Handle popup close.
  const handleCloseEditPopup = useCallback(() => {
    setSelectedEditUserId(null);
  }, [setSelectedEditUserId]);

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

      if (organizationId === undefined) {
        setIsLoadingOrganizationUnits(false);
        return;
      }

      try {
        const units = await getOrganizationUnit(organizationId);

        if (!isMounted) return;

        setOrganizationUnits(units ?? []);
        setUnitsOrganizationId(organizationId);
      } catch {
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
      const searchTerm = searchedUsers.trim();

      const roleIds = selectedRoles.flatMap((role) =>
        String(role.value).split(",").filter(Boolean)
      );

      const appIds = selectedApps.flatMap(
        (app) => String(app.value).split(",").filter(Boolean)
        // .map((value) => value.split("-")[0])
      );

      try {
        if (organizationId === undefined) {
          setUsers([]);
          setTotalCount(0);
          return;
        }

        if (searchTerm.length > 0 && searchTerm.length <= SEARCH_MIN_LENGTH) {
          setIsLoading(false);
          return;
        }

        setIsLoading(true);

        if (searchTerm.length >= SEARCH_MIN_LENGTH) {
          const response = await getUsers({
            searchTerm,
            organizationId: organizationId,
            roleIds,
            appIds,
          });

          if (isMounted) {
            setUsers(response.items ?? []);
            setTotalCount(response.totalCount ?? 0);
          }
          return;
        }
        const response = await getAllusers({
          organizationId: organizationId,
          roleIds,
          appIds,
          pageNumber: page,
          pageSize,
        });

        const fetchedUsers = response.items ?? [];

        if (isMounted) {
          setUsers(fetchedUsers);
          setTotalCount(response.totalCount ?? 0);
        }
      } catch {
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
    refreshKey, // Include refreshKey in the dependency array
    setTotalCount,
    setIsLoading,
    searchedUsers,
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
      } catch {
        if (isMounted) {
          setUserAssignments([]);
        }
      }
    };

    fetchUserAssignments();

    return () => {
      isMounted = false;
    };
  }, [users, organizationId, unitsOrganizationId, organizationUnits]);

  return {
    // state
    totalCount,
    isLoading,
    setPageSize,
    setRefreshKey,
    userAssignments,
    isLoadingOrganizationUnits,

    //username
    selectedUserName,

    // handlers
    handleEditUser,
    handleCloseEditPopup,
  };
};

export default useUserData;
