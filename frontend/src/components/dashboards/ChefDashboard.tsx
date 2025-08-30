import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Chip, Divider } from '@nextui-org/react';
import { Clock, CheckCircle, XCircle, ChefHat } from 'lucide-react';
import axios from 'axios';

interface Order {
  id: number;
  customer_name: string;
  status: string;
  total: number;
  notes?: string;
  created_at: string;
  items: any[];
}

const ChefDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const response = await axios.get('/orders');
      const kitchenOrders = response.data.filter((order: Order) => 
        ['pendiente', 'preparando'].includes(order.status)
      );
      setOrders(kitchenOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      await axios.patch(`/orders/${orderId}/status`, { status });
      fetchOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendiente': return 'warning';
      case 'preparando': return 'primary';
      case 'listo': return 'success';
      default: return 'default';
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Cocina</h1>
          <p className="text-gray-600">Gestiona los pedidos pendientes</p>
        </div>
        <div className="flex items-center space-x-2">
          <ChefHat className="w-6 h-6 text-orange-500" />
          <span className="text-sm font-medium text-gray-700">
            {orders.length} pedidos pendientes
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardBody className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-8 bg-gray-200 rounded"></div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Card className="shadow-lg">
          <CardBody className="p-12 text-center">
            <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No hay pedidos pendientes</h3>
            <p className="text-gray-500">¡Todo al día! Los nuevos pedidos aparecerán aquí.</p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <Card key={order.id} className="shadow-lg hover:shadow-xl transition-shadow">
              <CardBody className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">
                      Pedido #{order.id}
                    </h3>
                    <p className="text-gray-600">{order.customer_name}</p>
                  </div>
                  <div className="text-right">
                    <Chip color={getStatusColor(order.status)} variant="flat" size="sm">
                      {order.status.toUpperCase()}
                    </Chip>
                    <p className="text-xs text-gray-500 mt-1">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {formatTime(order.created_at)}
                    </p>
                  </div>
                </div>

                <Divider />

                <div className="space-y-2">
                  <h4 className="font-medium text-gray-700">Productos:</h4>
                  {order.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        {item.quantity}x {item.product_name}
                      </span>
                      <span className="font-medium">${item.price}</span>
                    </div>
                  ))}
                </div>

                {order.notes && (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-1">Notas:</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                      {order.notes}
                    </p>
                  </div>
                )}

                <Divider />

                <div className="flex space-x-2">
                  {order.status === 'pendiente' && (
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      onClick={() => updateOrderStatus(order.id, 'preparando')}
                      className="flex-1"
                    >
                      Preparar
                    </Button>
                  )}
                  {order.status === 'preparando' && (
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      onClick={() => updateOrderStatus(order.id, 'listo')}
                      className="flex-1"
                      startContent={<CheckCircle className="w-4 h-4" />}
                    >
                      Listo
                    </Button>
                  )}
                  <Button
                    size="sm"
                    color="danger"
                    variant="flat"
                    onClick={() => updateOrderStatus(order.id, 'cancelado')}
                    startContent={<XCircle className="w-4 h-4" />}
                  >
                    Cancelar
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChefDashboard;