/**
 * ============================================
 * ADMIN USUARIOS - Gestión de usuarios
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { usuariosApi } from '../../api';
import { useAuth } from '../../hooks/useAuth';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';

const ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Administrador' },
  { value: 'ADMIN', label: 'Administrador' },
  { value: 'DIRECTOR', label: 'Director' },
  { value: 'COORDINADOR', label: 'Coordinador' },
  { value: 'DOCENTE', label: 'Docente' },
  { value: 'SECRETARIA', label: 'Secretaria' },
  { value: 'ESTUDIANTE', label: 'Estudiante' },
  { value: 'PADRE', label: 'Padre / Acudiente' },
];

const emptyForm = {
  username: '', email: '', password: '', nombres: '', apellidos: '', rol: 'DOCENTE'
};

const AdminUsuarios = () => {
  const { user: currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [usuarios, setUsuarios] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const cargarUsuarios = useCallback(async () => {
    try {
      setLoading(true);
      const response = await usuariosApi.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search
      });
      setUsuarios(response.data || []);
      setPagination(response.pagination || pagination);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      toast.error(error.response?.data?.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, search]);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const abrirNuevo = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setErrors({});
    setShowModal(true);
  };

  const abrirEditar = (usuario) => {
    setEditingUser(usuario);
    setForm({
      username: usuario.username,
      email: usuario.email,
      password: '',
      nombres: usuario.nombres || '',
      apellidos: usuario.apellidos || '',
      rol: usuario.rol
    });
    setErrors({});
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {setErrors((prev) => ({ ...prev, [name]: '' }));}
  };

  const validar = () => {
    const nuevosErrores = {};
    if (!editingUser) {
      if (!form.username || form.username.length < 3) {nuevosErrores.username = 'Mínimo 3 caracteres';}
      if (!form.password || form.password.length < 6) {nuevosErrores.password = 'Mínimo 6 caracteres';}
    } else if (form.password && form.password.length < 6) {
      nuevosErrores.password = 'Mínimo 6 caracteres';
    }
    if (!form.email) {nuevosErrores.email = 'El email es requerido';}
    if (!form.nombres) {nuevosErrores.nombres = 'Los nombres son requeridos';}
    if (!form.apellidos) {nuevosErrores.apellidos = 'Los apellidos son requeridos';}
    setErrors(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) {return;}

    try {
      setSaving(true);
      if (editingUser) {
        const { username, ...updatable } = form;
        if (!updatable.password) {delete updatable.password;}
        await usuariosApi.update(editingUser.id, updatable);
        toast.success('Usuario actualizado exitosamente');
      } else {
        await usuariosApi.create(form);
        toast.success('Usuario creado exitosamente');
      }
      setShowModal(false);
      cargarUsuarios();
    } catch (error) {
      console.error('Error al guardar usuario:', error);
      toast.error(error.response?.data?.message || 'Error al guardar el usuario');
    } finally {
      setSaving(false);
    }
  };

  const toggleActivo = async (usuario) => {
    const accion = usuario.activo ? 'desactivar' : 'activar';
    if (!window.confirm(`¿Seguro que quieres ${accion} a ${usuario.nombres} ${usuario.apellidos}?`)) {return;}

    try {
      await usuariosApi.setActivo(usuario.id, !usuario.activo);
      toast.success(`Usuario ${usuario.activo ? 'desactivado' : 'activado'} correctamente`);
      cargarUsuarios();
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      toast.error(error.response?.data?.message || 'Error al cambiar el estado del usuario');
    }
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Usuarios
            <span className="page-subtitle">Solo el equipo de TI / soporte puede crear y administrar cuentas</span>
          </h1>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={abrirNuevo}>
            ➕ Nuevo Usuario
          </Button>
        </div>
      </div>

      <div className="table-wrapper">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <div className="search-input">
              <span className="search-icon" aria-hidden="true">🔍</span>
              <label htmlFor="search-usuarios" className="sr-only">Buscar usuarios</label>
              <input
                id="search-usuarios"
                type="text"
                placeholder="Buscar usuario..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar usuarios por nombre, usuario o email"
              />
            </div>
          </div>
          <div className="toolbar-right">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Total: {pagination.total} usuarios
            </span>
          </div>
        </div>

        <div className="table-container">
          <table className="table" role="table" aria-label="Lista de usuarios">
            <thead>
              <tr>
                <th scope="col">Usuario</th>
                <th scope="col">Nombre completo</th>
                <th scope="col">Email</th>
                <th scope="col">Rol</th>
                <th scope="col">Estado</th>
                <th scope="col">Último acceso</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center">Cargando...</td></tr>
              ) : usuarios.length === 0 ? (
                <tr><td colSpan={7} className="text-center">No hay usuarios registrados</td></tr>
              ) : usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="mono">{u.username}</td>
                  <td>{u.nombres} {u.apellidos}</td>
                  <td>{u.email}</td>
                  <td><span className="badge badge-secondary">{u.rol}</span></td>
                  <td>
                    <span className={`badge ${u.activo ? 'badge-success' : 'badge-danger'}`}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="mono">{u.ultimo_login ? new Date(u.ultimo_login).toLocaleString('es-ES') : 'Nunca'}</td>
                  <td>
                    <div className="cell-actions">
                      <button 
                        className="btn btn-sm btn-secondary" 
                        title="Editar" 
                        onClick={() => abrirEditar(u)}
                        aria-label={`Editar usuario ${u.username}`}
                      >
                        ✏️
                      </button>
                      <button
                        className={`btn btn-sm ${u.activo ? 'btn-danger' : 'btn-success'}`}
                        title={u.activo ? 'Desactivar' : 'Activar'}
                        onClick={() => toggleActivo(u)}
                        disabled={u.id === currentUser?.id}
                        aria-label={`${u.activo ? 'Desactivar' : 'Activar'} usuario ${u.username}`}
                      >
                        {u.activo ? '🚫' : '✅'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-pagination">
          <div className="pagination-info">
            Mostrando {usuarios.length} de {pagination.total} registros
          </div>
          <div className="pagination-controls">
            <button
              className="page-btn"
              disabled={pagination.page <= 1}
              onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
              aria-label="Página anterior"
            >
              ◀
            </button>
            <span className="page-btn active" aria-current="page">{pagination.page}</span>
            <button
              className="page-btn"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
              aria-label="Página siguiente"
            >
              ▶
            </button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingUser ? '✏️ Editar Usuario' : '➕ Nuevo Usuario'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={saving}>
              {editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <Input
              label="Usuario"
              name="username"
              value={form.username}
              onChange={handleChange}
              error={errors.username}
              disabled={!!editingUser}
              required={!editingUser}
              aria-label="Nombre de usuario"
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              required
              aria-label="Correo electrónico"
            />
          </div>
          <div className="form-row">
            <Input
              label="Nombres"
              name="nombres"
              value={form.nombres}
              onChange={handleChange}
              error={errors.nombres}
              required
              aria-label="Nombres del usuario"
            />
            <Input
              label="Apellidos"
              name="apellidos"
              value={form.apellidos}
              onChange={handleChange}
              error={errors.apellidos}
              required
              aria-label="Apellidos del usuario"
            />
          </div>
          <div className="form-row">
            <Input
              label={editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña'}
              name="password"
              type="password"
              placeholder={editingUser ? 'Dejar en blanco para no cambiarla' : 'Mínimo 6 caracteres'}
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              required={!editingUser}
              aria-label="Contraseña"
            />
            <Select
              label="Rol"
              name="rol"
              value={form.rol}
              onChange={handleChange}
              options={ROLES}
              aria-label="Rol del usuario"
            />
          </div>
        </form>
      </Modal>

      <style>{`
        .fade-in {
          animation: fadeIn 0.3s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fade-in {
            animation: none;
          }
        }
        .page-container {
          padding: var(--spacing-6);
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--spacing-6);
          flex-wrap: wrap;
          gap: var(--spacing-4);
        }
        .page-title {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
          margin: 0;
        }
        .page-subtitle {
          display: block;
          font-size: var(--text-sm);
          font-weight: var(--font-weight-normal);
          color: var(--text-secondary);
          margin-top: var(--spacing-1);
        }
        .page-actions {
          display: flex;
          gap: var(--spacing-3);
          align-items: center;
          flex-wrap: wrap;
        }
        .table-wrapper {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          overflow: hidden;
          box-shadow: var(--shadow-sm);
        }
        .table-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-4);
          border-bottom: 1px solid var(--border-color);
          flex-wrap: wrap;
          gap: var(--spacing-3);
        }
        .toolbar-left {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          flex-wrap: wrap;
        }
        .toolbar-right {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
        }
        .search-input {
          position: relative;
        }
        .search-input input {
          padding: var(--spacing-2) var(--spacing-3) var(--spacing-2) 36px;
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          width: 250px;
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .search-input input:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
        }
        .search-icon {
          position: absolute;
          left: var(--spacing-3);
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary);
        }
        .table-container {
          overflow-x: auto;
        }
        .table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--text-sm);
        }
        .table thead {
          background: var(--gray-50);
        }
        .table thead th {
          padding: var(--spacing-3) var(--spacing-4);
          text-align: left;
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          border-bottom: 2px solid var(--border-color);
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .table tbody tr {
          border-bottom: 1px solid var(--border-color);
          transition: all 0.3s ease;
        }
        .table tbody tr:last-child { border-bottom: none; }
        .table tbody tr:hover { background: var(--gray-50); }
        .table tbody td {
          padding: var(--spacing-3) var(--spacing-4);
          vertical-align: middle;
          color: var(--text-primary);
        }
        .cell-actions {
          display: flex;
          gap: var(--spacing-1);
          flex-wrap: wrap;
        }
        .text-center {
          text-align: center;
          padding: var(--spacing-6);
          color: var(--text-secondary);
        }
        .mono {
          font-family: monospace;
        }
        .table-pagination {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          border-top: 1px solid var(--border-color);
          flex-wrap: wrap;
          gap: var(--spacing-2);
        }
        .pagination-info {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .pagination-controls {
          display: flex;
          gap: var(--spacing-1);
          align-items: center;
        }
        .page-btn {
          padding: var(--spacing-1) var(--spacing-2);
          border: 1px solid var(--border-color);
          background: transparent;
          border-radius: var(--radius-sm);
          cursor: pointer;
          font-size: var(--text-sm);
          color: var(--text-secondary);
          min-width: 36px;
          min-height: 36px;
          transition: all 0.3s ease;
        }
        .page-btn:hover:not(:disabled) {
          background: var(--gray-100);
          border-color: var(--gray-400);
        }
        .page-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .page-btn.active {
          background: var(--primary-500);
          color: white;
          border-color: var(--primary-500);
        }
        .page-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          border: 0;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-4);
        }
        .badge {
          display: inline-block;
          padding: 2px 10px;
          border-radius: var(--radius-full);
          font-size: var(--text-xs);
          font-weight: var(--font-weight-medium);
        }
        .badge-success {
          background: var(--success-light);
          color: var(--success);
        }
        .badge-danger {
          background: var(--error-light);
          color: var(--error);
        }
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        .badge-secondary {
          background: var(--gray-200);
          color: var(--text-secondary);
        }
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: var(--spacing-2) var(--spacing-4);
          border: none;
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          cursor: pointer;
          transition: all 0.3s ease;
          min-height: 44px;
          min-width: 44px;
          justify-content: center;
          font-family: var(--font-family);
        }
        .btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .btn-primary {
          background: var(--primary-500);
          color: white;
        }
        .btn-primary:hover {
          background: var(--primary-600);
        }
        .btn-secondary {
          background: var(--gray-200);
          color: var(--text-primary);
        }
        .btn-secondary:hover {
          background: var(--gray-300);
        }
        .btn-success {
          background: var(--success);
          color: white;
        }
        .btn-success:hover {
          background: var(--success-dark);
        }
        .btn-danger {
          background: var(--error);
          color: white;
        }
        .btn-danger:hover {
          background: var(--error-dark);
        }
        .btn-sm {
          padding: var(--spacing-1) var(--spacing-2);
          font-size: var(--text-xs);
          min-height: 32px;
          min-width: 32px;
        }
        @media (max-width: 768px) {
          .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .page-actions {
            flex-direction: column;
            align-items: stretch;
          }
          .table-toolbar {
            flex-direction: column;
            align-items: stretch;
          }
          .search-input input {
            width: 100%;
          }
          .form-row {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .table tbody tr {
            transition: none;
          }
          .page-btn {
            transition: none;
          }
          .btn {
            transition: none;
          }
          .fade-in {
            animation: none;
          }
        }
        @media (prefers-contrast: high) {
          .search-input input {
            border: 2px solid var(--text-primary);
          }
          .search-input input:focus {
            outline: 3px solid var(--text-primary);
            outline-offset: 2px;
          }
          .page-btn.active {
            border: 2px solid var(--text-primary);
          }
          .btn-primary {
            border: 2px solid var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default AdminUsuarios;