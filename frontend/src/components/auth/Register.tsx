import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardBody, Input, Button, Select, SelectItem } from '@nextui-org/react';
import { Eye, EyeOff, Utensils } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cliente',
    phone: '',
    address: ''
  });
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();

  const roles = [
    { key: 'cliente', label: 'Cliente' },
    { key: 'cocinero', label: 'Cocinero' },
    { key: 'cajero', label: 'Cajero' },
    { key: 'administrador', label: 'Administrador' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register(formData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="p-4 shadow-2xl">
          <CardBody className="space-y-6">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="bg-gradient-to-r from-orange-500 to-red-500 p-3 rounded-full">
                  <Utensils className="w-8 h-8 text-white" />
                </div>
              </div>
              <h1 className="text-2xl font-bold text-gray-800">Crear Cuenta</h1>
              <p className="text-gray-600">Únete a nuestro restaurante</p>
            </div>

            {error && (
              <div className="p-3 bg-red-100 border border-red-300 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Nombre completo"
                placeholder="Tu nombre"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                classNames={{
                  input: "text-black",
                  label: "text-gray-700"
                }}
              />

              <Input
                type="email"
                label="Email"
                placeholder="tu@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                classNames={{
                  input: "text-black",
                  label: "text-gray-700"
                }}
              />
              
              <Input
                label="Contraseña"
                placeholder="Mínimo 6 caracteres"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                endContent={
                  <button
                    className="focus:outline-none"
                    type="button"
                    onClick={() => setIsVisible(!isVisible)}
                  >
                    {isVisible ? (
                      <EyeOff className="w-5 h-5 text-gray-400" />
                    ) : (
                      <Eye className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                }
                type={isVisible ? "text" : "password"}
                classNames={{
                  input: "text-black",
                  label: "text-gray-700"
                }}
              />

              <Select
                label="Rol"
                placeholder="Selecciona tu rol"
                selectedKeys={[formData.role]}
                onSelectionChange={(keys) => {
                  const role = Array.from(keys)[0] as string;
                  setFormData({ ...formData, role });
                }}
                classNames={{
                  trigger: "text-black",
                  label: "text-gray-700"
                }}
              >
                {roles.map((role) => (
                  <SelectItem key={role.key} value={role.key}>
                    {role.label}
                  </SelectItem>
                ))}
              </Select>

              <Input
                label="Teléfono (opcional)"
                placeholder="123-456-7890"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                classNames={{
                  input: "text-black",
                  label: "text-gray-700"
                }}
              />

              <Input
                label="Dirección (opcional)"
                placeholder="Tu dirección"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                classNames={{
                  input: "text-black",
                  label: "text-gray-700"
                }}
              />

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold"
                size="lg"
                isLoading={loading}
              >
                Registrarse
              </Button>
            </form>

            <div className="text-center">
              <p className="text-gray-600">
                ¿Ya tienes cuenta?{' '}
                <Link to="/login" className="text-orange-500 hover:text-orange-600 font-medium">
                  Inicia sesión
                </Link>
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Register;