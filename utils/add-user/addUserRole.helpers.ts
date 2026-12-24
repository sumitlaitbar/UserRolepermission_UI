import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";


// for for table
export const getLocationId =(value: DsSelectOption["value"]): string => {
  if (typeof value === "string") {
    return value;
  }

  return value
    .map((option) => getLocationId(option.value))
    .filter(Boolean)
    .join(",");
};

// Convert API users into dropdown options.
export const mapUsersToOptions = (users: any[]): DsSelectOption[] => {
  return users.map((user) => {
    const employeeId = user.pLegacyInfo?.employeeId ?? "";
    const domainId = user.domainId ?? user.pLegacyInfo?.domainId ?? "";
    const departmentName = user.pLegacyInfo?.departmentName ?? "";

    const fullName = [user.firstName, user.middleName, user.lastName]
      .filter((name) => name?.trim())
      .join(" ");

    const userLabel = `${fullName}${employeeId ? ` (${employeeId})` : ""}`;

    return {
      label: userLabel,
      value: String(user.personId),
      secondaryLabel: [domainId, departmentName].filter(Boolean).join(" - "),
    };
  });
};



