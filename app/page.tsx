import { UserRolePermissionPage } from "@/User-Role-Permission/components/UserRolePermissionPage";
import { UserRolePermissionContextProvider } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { ElLayoutProvider } from "@/lib/Elements/ERPComponents/DsElLayout/DsElLayoutContext";
const Home = () => {
  return (
    <ElLayoutProvider applicationName="User Role Permission" applicationVersion="1.0.0">
      <div className="UserRolePermissionUI">
        <UserRolePermissionContextProvider>
          <UserRolePermissionPage />
        </UserRolePermissionContextProvider>
      </div>
    </ElLayoutProvider>
  );
};

export default Home;
