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
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Textarea,
  Image,
  Switch
} from '@nextui-org/react';
import { Plus, Search, Edit, Trash2, Upload } from 'lucide-react';
import axios from 'axios';

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category_id: number;
  category_name: string;
  image_url?: string;
  available: boolean;
  created_at: string;
}

interface Category {
  id: number;
  name: string;
}

const ProductManagement: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    available: true
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        axios.get('/products'),
        axios.get('/categories')
      ]);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        category_id: product.category_id.toString(),
        available: product.available
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        price: '',
        category_id: '',
        available: true
      });
    }
    setSelectedFile(null);
    onOpen();
  };

  const saveProduct = async () => {
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('category_id', formData.category_id);
      formDataToSend.append('available', formData.available.toString());
      
      if (selectedFile) {
        formDataToSend.append('image', selectedFile);
      }

      if (editingProduct) {
        await axios.put(`/products/${editingProduct.id}`, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await axios.post('/products', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      
      fetchData();
      onClose();
      setEditingProduct(null);
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const deleteProduct = async (id: number) => {
    if (window.confirm('¿Estás seguro de eliminar este producto?')) {
      try {
        await axios.delete(`/products/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Productos</h2>
        <div className="flex items-center space-x-4">
          <Input
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            startContent={<Search className="w-4 h-4 text-gray-400" />}
            className="max-w-xs"
          />
          <Button
            color="primary"
            onClick={() => openModal()}
            startContent={<Plus className="w-4 h-4" />}
          >
            Nuevo Producto
          </Button>
        </div>
      </div>

      <Table
        aria-label="Tabla de productos"
        classNames={{
          wrapper: "shadow-lg"
        }}
      >
        <TableHeader>
          <TableColumn>PRODUCTO</TableColumn>
          <TableColumn>CATEGORÍA</TableColumn>
          <TableColumn>PRECIO</TableColumn>
          <TableColumn>DISPONIBLE</TableColumn>
          <TableColumn>ACCIONES</TableColumn>
        </TableHeader>
        <TableBody>
          {filteredProducts.map((product) => (
            <TableRow key={product.id}>
              <TableCell>
                <div className="flex items-center space-x-3">
                  {product.image_url && (
                    <Image
                      src={`http://localhost:3001${product.image_url}`}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded-lg"
                      fallbackSrc="https://via.placeholder.com/48x48"
                    />
                  )}
                  <div>
                    <p className="font-medium text-gray-800">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.description}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Chip variant="flat" color="secondary" size="sm">
                  {product.category_name}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="font-bold text-green-600">${product.price}</span>
              </TableCell>
              <TableCell>
                <Chip 
                  color={product.available ? 'success' : 'danger'} 
                  variant="flat" 
                  size="sm"
                >
                  {product.available ? 'Disponible' : 'No disponible'}
                </Chip>
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    isIconOnly
                    onClick={() => openModal(product)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    color="danger"
                    isIconOnly
                    onClick={() => deleteProduct(product.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Product Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="2xl">
        <ModalContent>
          <ModalHeader>
            {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
          </ModalHeader>
          <ModalBody className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nombre"
                placeholder="Nombre del producto"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Input
                label="Precio"
                placeholder="0.00"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                startContent={<span className="text-gray-500">$</span>}
              />
            </div>
            
            <Textarea
              label="Descripción"
              placeholder="Descripción del producto"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            
            <Select
              label="Categoría"
              placeholder="Selecciona una categoría"
              selectedKeys={formData.category_id ? [formData.category_id] : []}
              onSelectionChange={(keys) => {
                const categoryId = Array.from(keys)[0] as string;
                setFormData({ ...formData, category_id: categoryId });
              }}
              required
            >
              {categories.map((category) => (
                <SelectItem key={category.id.toString()} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </Select>

            <div className="flex items-center space-x-4">
              <Switch
                isSelected={formData.available}
                onValueChange={(value) => setFormData({ ...formData, available: value })}
              >
                Disponible
              </Switch>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Imagen del producto</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full"
                />
                {selectedFile && (
                  <p className="text-sm text-gray-600 mt-2">
                    Archivo seleccionado: {selectedFile.name}
                  </p>
                )}
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" onClick={onClose}>
              Cancelar
            </Button>
            <Button 
              color="primary" 
              onClick={saveProduct}
              disabled={!formData.name || !formData.price || !formData.category_id}
            >
              {editingProduct ? 'Actualizar' : 'Crear'}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default ProductManagement;