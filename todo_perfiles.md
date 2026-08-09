# TODO — Arreglar Perfiles de Todos los Roles

## Diagnóstico
- [x] Revisar routing (App.jsx) — NO existe ruta /perfil para ningún rol
- [x] Revisar Header.jsx — botón "Mi Perfil" navega a /admin/perfil (ruta inexistente → 404/redirect)
- [x] Revisar Header.jsx — botón "Configuración" navega a /admin/configuracion (ruta inexistente)
- [x] Revisar Sidebar.jsx — navItems hardcoded a /admin/ (rompe para docente/estudiante/padre)
- [x] Revisar AdminLayout.jsx — getPageInfo solo tiene rutas /admin/ (no /docente/, /estudiante/, /padres/)
- [x] Revisar AuthContext — tiene changePassword y loadUser (getMe)
- [x] Revisar browserApi authCtrl — tiene login, me, register, changePassword, logout (FALTA updateProfile)
- [x] Revisar UsuarioModel — tiene update() pero solo permite email, nombres, apellidos, rol (FALTA telefono, foto_url para perfil propio)

## Problemas Encontrados
1. **No existe página de Perfil** — el botón "Mi Perfil" del Header lleva a una ruta que no existe
2. **No existe página de Configuración** — el botón "Configuración" del Header lleva a una ruta que no existe
3. **Sidebar hardcoded a /admin/** — docentes, estudiantes y padres ven links de admin que no tienen permiso
4. **AdminLayout getPageInfo no reconoce rutas de docente/estudiante/padre** — títulos genéricos
5. **No hay endpoint de actualización de perfil propio** — falta PUT /auth/profile o similar
6. **Header no es role-aware** — navega a /admin/perfil sin importar el rol del usuario

## Soluciones
- [ ] Crear componente MiPerfil.jsx (página de perfil universal para todos los roles)
- [ ] Agregar endpoint updateProfile al authCtrl en browserApi.js
- [ ] Agregar updateProfile al UsuarioModel en browserApi.js
- [ ] Agregar updateProfile al authApi del frontend (auth.js)
- [ ] Agregar changePassword al authApi del frontend (auth.js) — ya existe en config
- [ ] Hacer el Sidebar role-aware (navItems según rol)
- [ ] Hacer el Header role-aware (navegación a /perfil según rol base)
- [ ] Hacer el AdminLayout getPageInfo role-aware
- [ ] Agregar rutas /perfil en App.jsx para todos los roles
- [ ] Hacer lo mismo en el backend (server.js + authController + routes)
- [ ] Rebuild del frontend
- [ ] Probar el demo
