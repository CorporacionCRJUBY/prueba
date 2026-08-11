/**
 * ============================================
 * ESTUDIANTES · API de estudiantes
 * ============================================
 * Servicio de cliente para el recurso /estudiantes.
 * Operaciones CRUD con validación de parámetros + estadísticas +
 * expediente + siguiente código + subida de foto.
 */

import api from './axios';

const estudiantesApi = {
  getAll: (params = {}) => {
    const cleanParams = {};
    
    if (params.search && params.search.trim() !== '') {
      cleanParams.search = params.search.trim();
    }
    
    if (params.page) {cleanParams.page = parseInt(params.page);}
    if (params.limit) {cleanParams.limit = parseInt(params.limit);}
    if (params.grado_id) {cleanParams.grado_id = parseInt(params.grado_id);}
    if (params.estado) {cleanParams.estado = params.estado;}
    
    if (import.meta.env.DEV) {
      console.log('📤 GET /estudiantes con params:', cleanParams);
    }
    
    return api.get('/estudiantes', { params: cleanParams })
      .then(response => {
        if (import.meta.env.DEV) {
          console.log('✅ Respuesta estudiantes:', {
            total: response.data?.length || 0,
            pagination: response.pagination
          });
        }
        return response;
      })
      .catch(error => {
        console.error('❌ Error en getAll estudiantes:', error);
        throw error;
      });
  },
  
  getById: async (id) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    
    if (import.meta.env.DEV) {
      console.log(`📤 GET /estudiantes/${id}`);
    }
    
    try {
      const response = await api.get(`/estudiantes/${id}`);
      if (import.meta.env.DEV) {
        console.log(`✅ GET /estudiantes/${id} - Éxito`);
      }
      return response;
    } catch (error) {
      console.error(`❌ GET /estudiantes/${id} - Error:`, error);
      throw error;
    }
  },
  
  create: (data) => {
    if (!data) {
      throw new Error('Datos del estudiante requeridos');
    }
    
    if (import.meta.env.DEV) {
      console.log('📤 POST /estudiantes:', data);
    }
    
    return api.post('/estudiantes', data)
      .then(response => {
        if (import.meta.env.DEV) {
          console.log('✅ Estudiante creado:', response);
        }
        return response;
      });
  },
  
  update: (id, data) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    
    if (!data) {
      throw new Error('Datos del estudiante requeridos');
    }
    
    if (import.meta.env.DEV) {
      console.log(`📤 PUT /estudiantes/${id}:`, data);
    }
    
    return api.put(`/estudiantes/${id}`, data)
      .then(response => {
        if (import.meta.env.DEV) {
          console.log(`✅ Estudiante ${id} actualizado`);
        }
        return response;
      });
  },
  
  delete: (id) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    
    if (import.meta.env.DEV) {
      console.log(`📤 DELETE /estudiantes/${id}`);
    }
    
    return api.delete(`/estudiantes/${id}`)
      .then(response => {
        if (import.meta.env.DEV) {
          console.log(`✅ Estudiante ${id} eliminado`);
        }
        return response;
      });
  },
  
  getStats: () => {
    if (import.meta.env.DEV) {
      console.log('📤 GET /estudiantes/stats');
    }
    
    return api.get('/estudiantes/stats')
      .then(response => {
        if (import.meta.env.DEV) {
          console.log('✅ Estadísticas obtenidas:', response);
        }
        return response;
      });
  },

  getExpediente: async (id) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    
    if (import.meta.env.DEV) {
      console.log(`📤 GET /estudiantes/${id}/expediente`);
    }
    
    try {
      const response = await api.get(`/estudiantes/${id}/expediente`);
      if (import.meta.env.DEV) {
        console.log(`✅ Expediente ${id} obtenido`);
      }
      return response;
    } catch (error) {
      console.error(`❌ GET /estudiantes/${id}/expediente - Error:`, error);
      throw error;
    }
  },

  getSiguienteCodigo: () => {
    if (import.meta.env.DEV) {
      console.log('📤 GET /estudiantes/siguiente-codigo');
    }
    return api.get('/estudiantes/siguiente-codigo');
  },

  uploadFoto: (id, fotoBase64) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    if (import.meta.env.DEV) {
      console.log(`📤 PUT /estudiantes/${id}/foto`);
    }
    return api.put(`/estudiantes/${id}/foto`, { foto: fotoBase64 });
  },

  uploadEncargadoFoto: (id, lado, fotoBase64) => {
    if (!id || isNaN(id)) {
      throw new Error('ID de estudiante inválido');
    }
    if (!lado || (lado !== 'frontal' && lado !== 'posterior')) {
      throw new Error('Lado debe ser "frontal" o "posterior"');
    }
    if (import.meta.env.DEV) {
      console.log(`📤 PUT /estudiantes/${id}/encargado-foto (${lado})`);
    }
    return api.put(`/estudiantes/${id}/encargado-foto`, { lado, foto: fotoBase64 });
  }
};

export default estudiantesApi;