import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Chip, Divider, Input } from '@nextui-org/react';
import { DollarSign, FileText, CheckCircle, Search, Receipt } from 'lucide-react';
import axios from 'axios';

interface Order {
  id: number;
  customer_name: string;
  status: string;
  total: number;
  created_at: string;
  items: any[];
}

interface Invoice {
  id: number;
  order_id: number;
  customer_name: string;
  total: number;
  paid: boolean;
  created_at: string;
}

const CashierDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    try {
      const [ordersRes, invoicesRes] = await Promise.all([
        axios.get('/orders'),
        axios.get('/invoices')
      ]);
      
      const readyOrders = ordersRes.data.filter((order: Order) => 
        order.status === 'listo'
      );
      setOrders(readyOrders);
      setInvoices(invoicesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const createInvoice = async (orderId: number) => {
    try {
      await axios.post(`/invoices/from-order/${orderId}`);
      fetchData();
    } catch (error) {
      console.error('Error creating invoice:', error);
    }
  };

  const markAsPaid = async (invoiceId: number) => {
    try {
      await axios.patch(`/invoices/${invoiceId}/pay`);
      fetchData();
    } catch (error) {
      console.error('Error marking as paid:', error);
    }
  };

  const deliverOrder = async (orderId: number) => {
    try {
      await axios.patch(`/orders/${orderId}/status`, { status: 'entregado' });
      fetchData();
    } catch (error) {
      console.error('Error delivering order:', error);
    }
  };

  const filteredInvoices = invoices.filter(invoice =>
    invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.id.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Caja</h1>
          <p className="text-gray-600">Gestiona pedidos listos y facturación</p>
        </div>
        <div className="flex items-center space-x-2">
          <DollarSign className="w-6 h-6 text-green-500" />
          <span className="text-sm font-medium text-gray-700">
            {orders.length} pedidos listos
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ready Orders */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span>Pedidos Listos</span>
          </h2>

          {orders.length === 0 ? (
            <Card>
              <CardBody className="p-8 text-center">
                <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No hay pedidos listos</p>
              </CardBody>
            </Card>
          ) : (
            orders.map((order) => (
              <Card key={order.id} className="shadow-lg">
                <CardBody className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold">Pedido #{order.id}</h3>
                      <p className="text-gray-600">{order.customer_name}</p>
                    </div>
                    <Chip color="success" variant="flat">
                      ${order.total}
                    </Chip>
                  </div>

                  <div className="space-y-1">
                    {order.items.map((item, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span>{item.quantity}x {item.product_name}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <Divider />

                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      onClick={() => createInvoice(order.id)}
                      startContent={<FileText className="w-4 h-4" />}
                      className="flex-1"
                    >
                      Facturar
                    </Button>
                    <Button
                      size="sm"
                      color="success"
                      onClick={() => deliverOrder(order.id)}
                      startContent={<CheckCircle className="w-4 h-4" />}
                      className="flex-1"
                    >
                      Entregar
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))
          )}
        </div>

        {/* Invoices */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-blue-500" />
              <span>Facturas</span>
            </h2>
            <Input
              placeholder="Buscar facturas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              startContent={<Search className="w-4 h-4 text-gray-400" />}
              className="max-w-xs"
              size="sm"
            />
          </div>

          <div className="max-h-96 overflow-y-auto space-y-3">
            {filteredInvoices.map((invoice) => (
              <Card key={invoice.id} className="shadow-lg">
                <CardBody className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-semibold">Factura #{invoice.id}</h4>
                      <p className="text-sm text-gray-600">{invoice.customer_name}</p>
                    </div>
                    <div className="text-right">
                      <Chip 
                        color={invoice.paid ? 'success' : 'warning'} 
                        variant="flat" 
                        size="sm"
                      >
                        {invoice.paid ? 'Pagado' : 'Pendiente'}
                      </Chip>
                      <p className="text-sm font-medium mt-1">${invoice.total}</p>
                    </div>
                  </div>

                  {!invoice.paid && (
                    <Button
                      size="sm"
                      color="success"
                      variant="flat"
                      onClick={() => markAsPaid(invoice.id)}
                      startContent={<DollarSign className="w-4 h-4" />}
                      className="w-full"
                    >
                      Marcar como Pagado
                    </Button>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CashierDashboard;