import React, { useState, useEffect } from 'react';
import { 
  Table, 
  TableHeader, 
  TableColumn, 
  TableBody, 
  TableRow, 
  TableCell, 
  Chip,
  Button,
  Input,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Divider
} from '@nextui-org/react';
import { Search, Eye, DollarSign, FileText } from 'lucide-react';
import axios from 'axios';

interface Invoice {
  id: number;
  order_id: number;
  customer_name: string;
  customer_email: string;
  total: number;
  tax: number;
  subtotal: number;
  payment_method: string;
  paid: boolean;
  created_at: string;
  items?: any[];
}

const InvoiceManagement: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const fetchInvoices = async () => {
    try {
      const response = await axios.get('/invoices');
      setInvoices(response.data);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const viewInvoice = async (invoice: Invoice) => {
    try {
      const response = await axios.get(`/invoices/${invoice.id}`);
      setSelectedInvoice(response.data);
      onOpen();
    } catch (error) {
      console.error('Error fetching invoice details:', error);
    }
  };

  const markAsPaid = async (invoiceId: number) => {
    try {
      await axios.patch(`/invoices/${invoiceId}/pay`);
      fetchInvoices();
      if (selectedInvoice?.id === invoiceId) {
        setSelectedInvoice({ ...selectedInvoice, paid: true });
      }
    } catch (error) {
      console.error('Error marking as paid:', error);
    }
  };

  const filteredInvoices = invoices.filter(invoice =>
    invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.id.toString().includes(searchTerm)
  );

  const getTotalRevenue = () => {
    return invoices
      .filter(invoice => invoice.paid)
      .reduce((total, invoice) => total + invoice.total, 0);
  };

  const getPendingAmount = () => {
    return invoices
      .filter(invoice => !invoice.paid)
      .reduce((total, invoice) => total + invoice.total, 0);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Facturas</h2>
        <div className="flex items-center space-x-4">
          <Input
            placeholder="Buscar facturas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            startContent={<Search className="w-4 h-4 text-gray-400" />}
            className="max-w-xs"
          />
        </div>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Ingresos Totales</p>
              <p className="text-2xl font-bold">${getTotalRevenue().toFixed(2)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-green-200" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100">Pendiente de Pago</p>
              <p className="text-2xl font-bold">${getPendingAmount().toFixed(2)}</p>
            </div>
            <FileText className="w-8 h-8 text-orange-200" />
          </div>
        </div>
        
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100">Total Facturas</p>
              <p className="text-2xl font-bold">{invoices.length}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-200" />
          </div>
        </div>
      </div>

      <Table
        aria-label="Tabla de facturas"
        classNames={{
          wrapper: "shadow-lg"
        }}
      >
        <TableHeader>
          <TableColumn>FACTURA</TableColumn>
          <TableColumn>CLIENTE</TableColumn>
          <TableColumn>PEDIDO</TableColumn>
          <TableColumn>TOTAL</TableColumn>
          <TableColumn>ESTADO</TableColumn>
          <TableColumn>FECHA</TableColumn>
          <TableColumn>ACCIONES</TableColumn>
        </TableHeader>
        <TableBody>
          {filteredInvoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>
                <p className="font-medium text-gray-800">#{invoice.id}</p>
              </TableCell>
              <TableCell>
                <div>
                  <p className="font-medium text-gray-800">{invoice.customer_name}</p>
                  <p className="text-xs text-gray-500">{invoice.customer_email}</p>
                </div>
              </TableCell>
              <TableCell>
                <p className="font-medium">#{invoice.order_id}</p>
              </TableCell>
              <TableCell>
                <span className="font-bold text-green-600">${invoice.total}</span>
              </TableCell>
              <TableCell>
                <Chip 
                  color={invoice.paid ? 'success' : 'warning'} 
                  variant="flat" 
                  size="sm"
                >
                  {invoice.paid ? 'Pagado' : 'Pendiente'}
                </Chip>
              </TableCell>
              <TableCell>
                {new Date(invoice.created_at).toLocaleDateString('es-ES')}
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    isIconOnly
                    onClick={() => viewInvoice(invoice)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  {!invoice.paid && (
                    <Button
                      size="sm"
                      variant="flat"
                      color="success"
                      isIconOnly
                      onClick={() => markAsPaid(invoice.id)}
                    >
                      <DollarSign className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Invoice Detail Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="2xl">
        <ModalContent>
          <ModalHeader>Factura #{selectedInvoice?.id}</ModalHeader>
          <ModalBody>
            {selectedInvoice && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-gray-700">Información del Cliente</h4>
                    <p className="font-medium">{selectedInvoice.customer_name}</p>
                    <p className="text-sm text-gray-600">{selectedInvoice.customer_email}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-700">Información de Pago</h4>
                    <p>Método: {selectedInvoice.payment_method}</p>
                    <Chip 
                      color={selectedInvoice.paid ? 'success' : 'warning'} 
                      variant="flat"
                      size="sm"
                    >
                      {selectedInvoice.paid ? 'Pagado' : 'Pendiente'}
                    </Chip>
                  </div>
                </div>

                <Divider />

                <div>
                  <h4 className="font-semibold text-gray-700 mb-3">Productos</h4>
                  <div className="space-y-2">
                    {selectedInvoice.items?.map((item, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-sm text-gray-600">
                            {item.quantity} x ${item.price}
                          </p>
                        </div>
                        <span className="font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Divider />

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>${selectedInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Impuestos:</span>
                    <span>${selectedInvoice.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold">
                    <span>Total:</span>
                    <span className="text-green-600">${selectedInvoice.total.toFixed(2)}</span>
                  </div>
                </div>

                {!selectedInvoice.paid && (
                  <Button
                    color="success"
                    onClick={() => markAsPaid(selectedInvoice.id)}
                    startContent={<DollarSign className="w-4 h-4" />}
                    className="w-full"
                  >
                    Marcar como Pagado
                  </Button>
                )}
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

export default InvoiceManagement;