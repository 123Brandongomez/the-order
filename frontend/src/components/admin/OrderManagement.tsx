import React, { useState, useEffect } from 'react';
import { 
  Image,
  Table, 
  TableHeader, 
  TableColumn, 
  TableBody, 
  TableRow, 
  TableCell, 
  Chip,
  Button,
  Input,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Divider
} from '@nextui-org/react';
import { Search, Eye, Edit } from 'lucide-react';
import axios from 'axios';

interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  status: string;
  total: number;
  notes?: string;
  created_at: string;
  items: any[];
}

const OrderManagement: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const statuses = [
    { key: '', label: 'Todos' },
    { key: 'pendiente', label: 'Pendiente' },
    { key: 'preparando', label: 'Preparando' },
    { key: 'listo', label: 'Listo' },
    { key: 'entregado', label: 'Entregado' },
    { key: 'cancelado', label: 'Cancelado' }
  ];

  const fetchOrders = async () => {
    try {
      const response = await axios.get('/orders');
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const viewOrder = (order: Order) => {
    setSelectedOrder(order);
    onOpen();
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      await axios.patch(`/orders/${orderId}/status`, { status });
      fetchOrders();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status });
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pendiente': return 'warning';
      case 'preparando': return 'primary';
      case 'listo': return 'success';
      case 'entregado': return 'default';
      case 'cancelado': return 'danger';
      default: return 'default';
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.id.toString().includes(searchTerm);
    const matchesStatus = statusFilter === '' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Pedidos</h2>
        <div className="flex items-center space-x-4">
          <Input
            placeholder="Buscar pedidos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            startContent={<Search className="w-4 h-4 text-gray-400" />}
            className="max-w-xs"
          />
          <Select
            placeholder="Filtrar por estado"
            selectedKeys={statusFilter ? [statusFilter] : []}
            onSelectionChange={(keys) => {
              const status = Array.from(keys)[0] as string;
              setStatusFilter(status || '');
            }}
            className="max-w-xs"
          >
            {statuses.map((status) => (
              <SelectItem key={status.key} value={status.key}>
                {status.label}
              </SelectItem>
            ))}
          </Select>
        </div>
      </div>

      <Table
        aria-label="Tabla de pedidos"
        classNames={{
          wrapper: "shadow-lg"
        }}
      >
        <TableHeader>
          <TableColumn>PEDIDO</TableColumn>
          <TableColumn>CLIENTE</TableColumn>
          <TableColumn>ESTADO</TableColumn>
          <TableColumn>TOTAL</TableColumn>
          <TableColumn>FECHA</TableColumn>
          <TableColumn>ACCIONES</TableColumn>
        </TableHeader>
        <TableBody>
          {filteredOrders.map((order) => (
            <TableRow key={order.id}>
              <TableCell>
                <p className="font-medium text-gray-800">#{order.id}</p>
              </TableCell>
              <TableCell>
                <div>
                  <p className="font-medium text-gray-800">{order.customer_name}</p>
                  <p className="text-xs text-gray-500">{order.customer_email}</p>
                </div>
              </TableCell>
              <TableCell>
                <Chip color={getStatusColor(order.status)} variant="flat" size="sm">
                  {order.status.toUpperCase()}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="font-bold text-green-600">${order.total}</span>
              </TableCell>
              <TableCell>
                {new Date(order.created_at).toLocaleDateString('es-ES')}
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    isIconOnly
                    onClick={() => viewOrder(order)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Order Detail Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="2xl">
        <ModalContent>
          <ModalHeader>Detalle del Pedido #{selectedOrder?.id}</ModalHeader>
          <ModalBody>
            {selectedOrder && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-gray-700">Cliente</h4>
                    <p>{selectedOrder.customer_name}</p>
                    <p className="text-sm text-gray-600">{selectedOrder.customer_email}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-700">Estado</h4>
                    <Chip color={getStatusColor(selectedOrder.status)} variant="flat">
                      {selectedOrder.status.toUpperCase()}
                    </Chip>
                  </div>
                </div>

                <Divider />

                <div>
                  <h4 className="font-semibold text-gray-700 mb-3">Productos</h4>
                  <div className="space-y-2">
                    {selectedOrder.items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-3">
                          {item.image_url && (
                            <Image
                              as="img"
                              src={`http://localhost:3001${item.image_url}`}
                              alt={item.product_name}
                              className="w-10 h-10 object-cover rounded"
                              fallbackSrc="https://via.placeholder.com/40x40"
                            />
                          )}
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            <p className="text-sm text-gray-600">Cantidad: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div>
                    <h4 className="font-semibold text-gray-700">Notas</h4>
                    <p className="text-gray-600 bg-gray-50 p-3 rounded">{selectedOrder.notes}</p>
                  </div>
                )}

                <Divider />

                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold">Total:</span>
                  <span className="text-xl font-bold text-green-600">${selectedOrder.total}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status !== 'entregado' && selectedOrder.status !== 'cancelado' && (
                    <>
                      {selectedOrder.status === 'pendiente' && (
                        <Button
                          size="sm"
                          color="primary"
                          variant="flat"
                          onClick={() => updateOrderStatus(selectedOrder.id, 'preparando')}
                        >
                          Marcar como Preparando
                        </Button>
                      )}
                      {selectedOrder.status === 'preparando' && (
                        <Button
                          size="sm"
                          color="success"
                          variant="flat"
                          onClick={() => updateOrderStatus(selectedOrder.id, 'listo')}
                        >
                          Marcar como Listo
                        </Button>
                      )}
                      {selectedOrder.status === 'listo' && (
                        <Button
                          size="sm"
                          color="success"
                          onClick={() => updateOrderStatus(selectedOrder.id, 'entregado')}
                        >
                          Marcar como Entregado
                        </Button>
                      )}
                      <Button
                        size="sm"
                        color="danger"
                        variant="flat"
                        onClick={() => updateOrderStatus(selectedOrder.id, 'cancelado')}
                      >
                        Cancelar Pedido
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" onClick={onClose}>
              Cerrar
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default OrderManagement;