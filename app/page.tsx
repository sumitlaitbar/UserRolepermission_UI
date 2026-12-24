import { UserRolePermissionLogPage } from "@/components/user-role-permission-Log/UserRolePermissionLogPage";
import { UserRolePermissionContextProvider } from "@/context/UserRolePermissionContext";
import { ElLayoutProvider } from "@/lib/Elements/ERPComponents/DsElLayout/DsElLayoutContext";
const Home = () => {
  return (
    <ElLayoutProvider applicationName="User Role Permission" applicationVersion="1.0.0">
      <div className="UserRolePermissionUI">
        <UserRolePermissionContextProvider>
          <UserRolePermissionLogPage />
        </UserRolePermissionContextProvider>
      </div>
    </ElLayoutProvider>
  );
};

export default Home;
