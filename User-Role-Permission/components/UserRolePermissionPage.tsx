import DsSingleSelect from "@/lib/Components/DsComponents/DsSelect/DsSingleSelect";

export const UserRolePermissionPage = () => {
  return (
    <div>
      <h1>User Role Permission Page</h1>
      <DsSingleSelect id="organization" label="Organization" placeholder="Select Organization" />
    </div>
  );
};
