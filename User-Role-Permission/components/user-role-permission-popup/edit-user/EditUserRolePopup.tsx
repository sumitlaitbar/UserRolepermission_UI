"use client";

import React, { useEffect, useMemo, useState } from "react";

import style from "./EditUserRolePopup.module.css";

import {
  OrganizationUnit,
  UpdateUserRoleRequest,
  UserRoleApiResponse,
} from "@/User-Role-Permission/types/type";

import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import DsName from "@/lib/Elements/DsComponents/DsName/DsName";

import {
  getUserRoles,
  updateUserRoles,
} from "@/User-Role-Permission/services/user-role-permission-popup/edit-user/edituserService";

import { getApps } from "@/User-Role-Permission/services/app/appService";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import Loader from "@/lib/Elements/DsComponents/DsLoader/loader";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";

interface EditUserRolePopupProps {
  userId: number;
  userName: string;
  organizationUnits: OrganizationUnit[];
  isLoadingOrganizationUnits: boolean;
  onClose: () => void;
}

const getAppsLabel = (appNames: string[] | null | undefined): string => {
  if (appNames === null) {
    return "Apps unavailable";
  }

  return appNames && appNames.length > 0 ? appNames.join(", ") : "No apps assigned";
};

const getAppsByRole = async (
  organizationId: number | undefined,
  assignments: UserRoleApiResponse[]
): Promise<{ appsByRole: Record<number, string[] | null>; errorMessage: string }> => {
  if (assignments.length === 0) {
    return { appsByRole: {}, errorMessage: "" };
  }

  const roleIds = Array.from(new Set(assignments.map((assignment) => assignment.roleId)));

  if (organizationId === undefined) {
    return {
      appsByRole: Object.fromEntries(roleIds.map((roleId) => [roleId, null])),
      errorMessage: "Unable to load apps without a selected organization.",
    };
  }

  try {
    const roleApps = await Promise.all(
      roleIds.map(async (roleId) => {
        console.log("Checking Role ID:", roleId);

        const apps = await getApps(organizationId, [String(roleId)]);

        console.log("Role ID:", roleId);
        console.log(
          "Belonging App IDs:",
          apps.map((app) => app.appId)
        );

        console.table(apps);

        return [roleId, apps.map((app) => app.appName)] as const;
      })
    );

    return { appsByRole: Object.fromEntries(roleApps), errorMessage: "" };
  } catch (error) {
    console.error("Error fetching apps for role assignments:", error);

    return {
      appsByRole: Object.fromEntries(roleIds.map((roleId) => [roleId, null])),
      errorMessage: "Unable to load apps for the assigned roles.",
    };
  }
};

// eslint-disable-next-line max-lines-per-function
const EditUserRolePopup = ({
  userId,
  userName,
  organizationUnits,
  isLoadingOrganizationUnits,
  onClose,
}: EditUserRolePopupProps): React.ReactElement => {
  const { context } = useUserRolePermissionContext();
  const { roleOptions, selectedOrganization } = context;

  // Store existing user-role assignments
  const [userRoleAssignments, setUserRoleAssignments] = useState<UserRoleApiResponse[]>([]);

  // Store apps against their respective RoleId
  const [appsByRole, setAppsByRole] = useState<Record<number, string[] | null>>({});

  // Store selected Organization Unit against UserRoleId
  const [selectedUnitIds, setSelectedUnitIds] = useState<Record<number, string>>({});

  // Keep the popup loading until assignments and their apps have both loaded.
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Get selected Organization ID
  const selectedOrganizationId = useOrganizationId();
  const isPopupLoading = isLoading || isLoadingOrganizationUnits;

  // Convert Organization Units into dropdown options
  const organizationUnitOptions = useMemo<DsSelectOption[]>(
    () =>
      (organizationUnits ?? []).map((unit) => ({
        value: String(unit.organizationUnitId),
        label: unit.organizationUnitName,
      })),
    [organizationUnits]
  );

  // Open and close popup
  useEffect(() => {
    OpenPopup("EditUserPopup");

    return () => {
      ClosePopup("EditUserPopup");
    };
  }, []);

  // GET assignments and their role apps using one popup loading state
  useEffect(() => {
    let isMounted = true;

    const fetchAssignmentsAndApps = async () => {
      try {
        setIsLoading(true);
        setErrorMessage("");
        setUserRoleAssignments([]);
        setAppsByRole({});

        const assignments = await getUserRoles(userId);
        console.log("User ID:", userId);
        console.log("API Assignments:", assignments);
        console.log("Total Assignments:", assignments.length);
        if (!isMounted) return;

        setUserRoleAssignments(assignments);

        // Preselect existing Organization Unit for every UserRoleId
        const initialSelections: Record<number, string> = {};

        assignments.forEach((assignment) => {
          initialSelections[assignment.userRoleId] = String(assignment.organizationUnitId);
        });
        setSelectedUnitIds(initialSelections);

        console.log("Initial Selected Unit IDs:", initialSelections);
        console.log("Organization Unit Options:", organizationUnitOptions);
        const appResult = await getAppsByRole(selectedOrganizationId, assignments);

        if (!isMounted) return;

        setAppsByRole(appResult.appsByRole);
        setErrorMessage(appResult.errorMessage);
      } catch (error) {
        console.error("Error fetching user assignments:", error);

        if (isMounted) {
          setUserRoleAssignments([]);
          setSelectedUnitIds({});
          setErrorMessage("Unable to load existing user assignments.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchAssignmentsAndApps();

    return () => {
      isMounted = false;
    };
  }, [selectedOrganizationId, userId]);

  // Update one assignment's selected Organization Unit
  const handleUnitChange = (userRoleId: number, organizationUnitId: string) => {
    setSelectedUnitIds((previous) => ({
      ...previous,
      [userRoleId]: organizationUnitId,
    }));
  };

  // PATCH only changed assignments
  const handleEditUser = async () => {
    try {
      setErrorMessage("");

      if (userRoleAssignments.length === 0) {
        setErrorMessage("No existing role assignments found for this user.");
        return;
      }

      // Find only assignments whose Organization Unit changed
      const assignments = userRoleAssignments
        .filter(
          (assignment) =>
            Number(selectedUnitIds[assignment.userRoleId]) !== Number(assignment.organizationUnitId)
        )
        .map((assignment) => ({
          userRoleId: assignment.userRoleId,
          organizationUnitId: Number(selectedUnitIds[assignment.userRoleId]),
        }));

      if (assignments.length === 0) {
        setErrorMessage("No changes found.");
        return;
      }

      // Validate selected Organization Units
      if (
        assignments.some(
          (assignment) =>
            !isFinite(assignment.organizationUnitId) || assignment.organizationUnitId <= 0
        )
      ) {
        setErrorMessage("Please select a valid organization unit for every assignment.");
        return;
      }

      setIsSaving(true);

      const payload: UpdateUserRoleRequest = {
        assignments,
      };

      const response = await updateUserRoles(userId, payload);

      if (!response.success) {
        throw new Error(response.message || "Unable to update assignments.");
      }

      onClose();
    } catch (error) {
      console.error("Error updating organization units:", error);

      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong while updating assignments."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const hasLocationChanged = userRoleAssignments.some(
    (assignment) =>
      selectedUnitIds[assignment.userRoleId] &&
      Number(selectedUnitIds[assignment.userRoleId]) !== Number(assignment.organizationUnitId)
  );
  return (
    <DsPopup
      id="EditUserPopup"
      title="Edit"
      size="medium"
      type="standard"
      position="center"
      onClose={onClose}
    >
      <div className={style.editContainer}>
        {/* User Details */}
        <div className={style.userDetails}>
          <div className={style.userNameText}>
            <DsName id={`edit-user-name-${userId}`} name={`User: ${userName}`} />
          </div>

          <p style={{ font: "small-caption", color: "grey" }}>User ID: {userId}</p>
        </div>

        {/* Assignments and Apps */}
        <div className={style.editContent}>
          {isPopupLoading ? (
            <Loader type="trail" />
          ) : (
            <>
              {errorMessage && <p className={style.errorMessage}>{errorMessage}</p>}
              {userRoleAssignments.map((assignment) => {
                // Get Role Name
                const roleName = roleOptions.find(
                  (option) =>
                    typeof option.value === "string" &&
                    option.value.split(",").includes(String(assignment.roleId))
                )?.label;

                // Get selected Organization Unit

                const selectedUnit = organizationUnitOptions.find(
                  (option) => option.value === String(selectedUnitIds[assignment.userRoleId])
                );

                console.log("UserRoleId:", assignment.userRoleId);
                console.log("Selected Unit:", selectedUnit);

                // Get apps for this Role
                const appNames = appsByRole[assignment.roleId];

                // Prepare Role and App display
                const appsLabel = getAppsLabel(appNames);

                const roleAndApps = [roleName ?? `Role ${assignment.roleId}`, appsLabel].join(
                  " - "
                );

                return (
                  <div key={assignment.userRoleId} className={style.organizationUnitWrapper}>
                    <div className={style.roleName}>
                      <DsName id={`role-apps-${assignment.userRoleId}`} name={roleAndApps} />
                    </div>

                    <div className={style.locationSelect}>
                      {!selectedUnit ? (
                        <p className={style.errorMessage}>Location not found </p>
                      ) : (
                        <DsSingleSelect
                          id={`unit-${assignment.userRoleId}`}
                          label="Change Location"
                          placeholder="Select Organization Unit"
                          options={organizationUnitOptions}
                          selectedOption={selectedUnit}
                          setSelectOption={(option) => {
                            const value = typeof option?.value === "string" ? option.value : "";
                            handleUnitChange(assignment.userRoleId, value);
                          }}
                          disable={isSaving}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {errorMessage && <p className={style.errorMessage}>{errorMessage}</p>}
            </>
          )}
        </div>

        {/* Submit Button */}
        {!isPopupLoading && (
          <div className={style.submitWrapper}>
            <DsButton
              id="SubmitOrganizationUnits"
              label={isSaving ? "Submitting..." : "Submit"}
              buttonSize="btnMedium"
              buttonColor="btnPrimary"
              buttonViewStyle="btnContained"
              disable={isSaving || isPopupLoading || !hasLocationChanged}
              onClick={handleEditUser}
            />
          </div>
        )}
      </div>
    </DsPopup>
  );
};

export default EditUserRolePopup;
