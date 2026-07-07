import { Outlet } from "react-router-dom";
import Layout from "../Components/Layout"; // your sidebar layout
import SubscriptionExpiryGate from "../Components/FeatureBasedAccess/SubscriptionExpiryGate";

const AppLayout = () => {
  return (
    <>
     <SubscriptionExpiryGate />
    <Layout>
      <Outlet />
    </Layout>
    </>
  );
};

export default AppLayout;
