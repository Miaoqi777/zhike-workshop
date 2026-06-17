import { Layout } from 'antd';
import AppHeader from './AppHeader';
import AppSidebar from './AppSidebar';
import MobileBottomNav from './MobileBottomNav';

const { Content } = Layout;

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <Layout className="min-h-screen">
      <AppSidebar />
      <Layout>
        <AppHeader />
        <Content className="p-4 md:p-6 bg-gray-50 overflow-auto pb-16 md:pb-6">
          {children}
        </Content>
      </Layout>
      <MobileBottomNav />
    </Layout>
  );
}
