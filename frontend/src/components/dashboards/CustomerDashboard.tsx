import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Image, Chip, Divider, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from '@nextui-org/react';
import { Plus, Minus, ShoppingCart, Clock, Package } from 'lucide-react';
import axios from 'axios';

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category_name: string;
  image_url?: string;
  available: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface Order {
  id: number;
  status: string;
  total: number;
  created_at: string;
  items: any[];
}

const CustomerDashboard: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes, ordersRes] = await Promise.all([
        axios.get('/products'),
        axios.get('/categories'),
        axios.get('/orders')
      ]);
      
      const availableProducts = productsRes.data
        .filter((p: Product) => p.available)
        .map(p => ({
          ...p,
          id: Number(p.id),
          price: Number(p.price)
        }));
      setProducts(availableProducts);
      setCategories(categoriesRes.data);
      setOrders(ordersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredProducts = selectedCategory !== null 
    ? products.filter(p => Number(p.category_name) === selectedCategory)
    : products;

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => Number(item.product.id) === Number(product.id));
      if (existing) {
        return prev.map(item =>
          Number(item.product.id) === Number(product.id)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity === 0) {
      setCart(prev => prev.filter(item => item.product.id !== productId));
    } else {
      setCart(prev =>
        prev.map(item =>
          item.product.id === productId ? { ...item, quantity } : item
        )
      );
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.product.price * item.quantity), 0);
  };

  const placeOrder = async () => {
    try {
      const orderItems = cart.map(item => ({
        product_id: item.product.id.toString(), // Ensure it's a string
        quantity: item.quantity
      }));

      await axios.post('http://localhost:3001/api/orders', { 
        items: orderItems,
        notes: '' // Add empty notes field as it's expected by the backend
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` // Ensure auth token is sent
        }
      });
      
      setCart([]);
      fetchData();
      onClose();
    } catch (error) {
      console.error('Error placing order:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
      }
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Menú</h1>
          <p className="text-gray-600">Selecciona tus productos favoritos</p>
        </div>
        <div className="flex items-center space-x-4">
          <Button
            color="primary"
            variant="flat"
            onClick={onOpen}
            startContent={<ShoppingCart className="w-4 h-4" />}
          >
            Carrito ({cart.length})
          </Button>
        </div>
      </div>

      {/* Categories Filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={selectedCategory === null ? "solid" : "flat"}
          color="primary"
          onClick={() => setSelectedCategory(null)}
        >
          Todos
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            size="sm"
            variant={selectedCategory === category.id ? "solid" : "flat"}
            color="primary"
            onClick={() => setSelectedCategory(category.id)}
          >
            {category.name}
          </Button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <Card key={product.id} className="shadow-lg hover:shadow-xl transition-shadow">
            <CardBody className="p-0">
              {product.image_url && (
                <Image
                  src={`http://localhost:3001${product.image_url}`}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                  fallbackSrc="https://via.placeholder.com/300x200?text=Sin+Imagen"
                />
              )}
              
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
                  <p className="text-sm text-gray-600">{product.description}</p>
                  <Chip size="sm" variant="flat" color="secondary" className="mt-1">
                    {product.category_name}
                  </Chip>
                </div>

                <Divider />

                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-green-600">
                    ${product.price}
                  </span>
                  
                  {cart.find(item => item.product.id === product.id) ? (
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        onClick={() => updateQuantity(product.id, 
                          (cart.find(item => item.product.id === product.id)?.quantity || 1) - 1
                        )}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="font-semibold min-w-8 text-center">
                        {cart.find(item => item.product.id === product.id)?.quantity}
                      </span>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="success"
                        onClick={() => updateQuantity(product.id, 
                          (cart.find(item => item.product.id === product.id)?.quantity || 0) + 1
                        )}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      color="primary"
                      variant="flat"
                      onClick={() => addToCart(product)}
                      startContent={<Plus className="w-4 h-4" />}
                    >
                      Agregar
                    </Button>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center space-x-2">
          <Clock className="w-5 h-5 text-orange-500" />
          <span>Mis Pedidos Recientes</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.slice(0, 6).map((order) => (
            <Card key={order.id} className="shadow-lg">
              <CardBody className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold">Pedido #{order.id}</h4>
                    <p className="text-sm text-gray-600">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Chip color={getStatusColor(order.status)} variant="flat" size="sm">
                    {order.status.toUpperCase()}
                  </Chip>
                </div>
                <p className="text-lg font-bold text-green-600">${order.total}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>

      {/* Cart Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="2xl">
        <ModalContent>
          <ModalHeader>Carrito de Compras</ModalHeader>
          <ModalBody>
            {cart.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Tu carrito está vacío</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                    {item.product.image_url && (
                      <Image
                        src={`http://localhost:3001${item.product.image_url}`}
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded"
                        fallbackSrc="https://via.placeholder.com/64x64"
                      />
                    )}
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.product.name}</h4>
                      <p className="text-green-600 font-medium">${item.product.price}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="font-semibold min-w-8 text-center">{item.quantity}</span>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="success"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="font-bold min-w-16 text-right">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
                
                <Divider />
                
                <div className="flex justify-between items-center text-xl font-bold">
                  <span>Total:</span>
                  <span className="text-green-600">${getCartTotal().toFixed(2)}</span>
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" onClick={onClose}>
              Continuar Comprando
            </Button>
            {cart.length > 0 && (
              <Button color="primary" onClick={placeOrder}>
                Realizar Pedido
              </Button>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default CustomerDashboard;