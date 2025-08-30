import React, { ReactNode } from 'react';
import { Button, Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Avatar } from '@nextui-org/react';
import { LogOut, User, Utensils } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'administrador': return 'text-red-600';
      case 'cocinero': return 'text-orange-600';
      case 'cajero': return 'text-green-600';
      case 'cliente': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'administrador': return 'Administrador';
      case 'cocinero': return 'Cocinero';
      case 'cajero': return 'Cajero';
      case 'cliente': return 'Cliente';
      default: return role;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50">
      <header className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-orange-500 to-red-500 p-2 rounded-lg">
                <Utensils className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Restaurante</h1>
                <p className="text-xs text-gray-500">Sistema de Gestión</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-800">{user?.name}</p>
                <p className={`text-xs font-semibold ${getRoleColor(user?.role || '')}`}>
                  {getRoleLabel(user?.role || '')}
                </p>
              </div>

              <Dropdown>
                <DropdownTrigger>
                  <Avatar
                    name={user?.name}
                    className="cursor-pointer bg-gradient-to-r from-orange-500 to-red-500 text-white"
                    size="sm"
                  />
                </DropdownTrigger>
                <DropdownMenu aria-label="Menú de usuario">
                  <DropdownItem key="profile" startContent={<User className="w-4 h-4" />}>
                    Perfil
                  </DropdownItem>
                  <DropdownItem
                    key="logout"
                    color="danger"
                    startContent={<LogOut className="w-4 h-4" />}
                    onClick={logout}
                  >
                    Cerrar Sesión
                  </DropdownItem>
                </DropdownMenu>
              </Dropdown>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;