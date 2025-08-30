import React, { useState, useEffect } from 'react';
import { Card, CardBody, Tabs, Tab } from '@nextui-org/react';
import { Users, Package, ShoppingCart, FileText, BarChart3 } from 'lucide-react';
import axios from 'axios';
import UserManagement from '../admin/UserManagement';
import ProductManagement from '../admin/ProductManagement';
import CategoryManagement from '../admin/CategoryManagement';
import OrderManagement from '../admin/OrderManagement';
import InvoiceManagement from '../admin/InvoiceManagement';

const AdminDashboard: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState('users');
  const [stats, setStats] = useState({
    users: 0,
    products: 0,
    orders: 0,
    invoices: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // axios is pre-configured with the base URL and auth headers in AuthContext
        const response = await axios.get('/dashboard/stats');
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        // Optionally, show an error message to the user
      }
    };

    fetchStats();
  }, []);

  const displayStats = [
    { title: 'Usuarios', value: stats.users, icon: Users, color: 'bg-blue-500' },
    { title: 'Productos', value: stats.products, icon: Package, color: 'bg-green-500' },
    { title: 'Pedidos', value: stats.orders, icon: ShoppingCart, color: 'bg-orange-500' },
    { title: 'Facturas', value: stats.invoices, icon: FileText, color: 'bg-purple-500' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Panel de Administración</h1>
          <p className="text-gray-600">Gestiona todo el sistema del restaurante</p>
        </div>
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-6 h-6 text-orange-500" />
          <span className="text-sm font-medium text-gray-700">Dashboard</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayStats.map((stat, index) => (
          <Card key={index} className="shadow-lg">
            <CardBody className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Management Tabs */}
      <Card className="shadow-lg">
        <CardBody className="p-0">
          <Tabs
            selectedKey={selectedTab}
            onSelectionChange={(key) => setSelectedTab(key as string)}
            classNames={{
              tabList: "w-full relative rounded-none p-0 bg-gray-50",
              cursor: "w-full bg-gradient-to-r from-orange-500 to-red-500",
              tab: "max-w-fit px-6 h-12",
              tabContent: "group-data-[selected=true]:text-white"
            }}
          >
            <Tab
              key="users"
              title={
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4" />
                  <span>Usuarios</span>
                </div>
              }
            >
              <UserManagement />
            </Tab>
            <Tab
              key="categories"
              title={
                <div className="flex items-center space-x-2">
                  <Package className="w-4 h-4" />
                  <span>Categorías</span>
                </div>
              }
            >
              <CategoryManagement />
            </Tab>
            <Tab
              key="products"
              title={
                <div className="flex items-center space-x-2">
                  <Package className="w-4 h-4" />
                  <span>Productos</span>
                </div>
              }
            >
              <ProductManagement />
            </Tab>
            <Tab
              key="orders"
              title={
                <div className="flex items-center space-x-2">
                  <ShoppingCart className="w-4 h-4" />
                  <span>Pedidos</span>
                </div>
              }
            >
              <OrderManagement />
            </Tab>
            <Tab
              key="invoices"
              title={
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>Facturas</span>
                </div>
              }
            >
              <InvoiceManagement />
            </Tab>
          </Tabs>
        </CardBody>
      </Card>
    </div>
  );
};

export default AdminDashboard;
