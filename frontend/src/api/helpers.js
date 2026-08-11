/**
 * ============================================
 * HELPERS · Utilidades de la capa de API
 * ============================================
 * Funciones auxiliares: buildQueryString (limpia params nulos),
 * handleApiError (normaliza errores a formato unificado).
 */

export const buildQueryString = (params) => {
  const cleanParams = {};
  
  Object.keys(params).forEach(key => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') {
      cleanParams[key] = value;
    }
  });
  
  const queryString = new URLSearchParams(cleanParams).toString();
  return queryString ? `?${queryString}` : '';
};

export const handleApiError = (error) => {
  const errorData = {
    success: false,
    message: 'Error en la solicitud',
    status: error.response?.status || 500,
    originalError: error,
  };

  if (error.response) {
    errorData.message = error.response.data?.message || 
                        error.response.statusText || 
                        'Error en el servidor';
    
    if (error.response.data?.errors) {
      errorData.errors = error.response.data.errors;
    }
  } else if (error.request) {
    errorData.message = 'No se pudo conectar con el servidor. Verifica tu conexión.';
  } else {
    errorData.message = error.message || 'Error al realizar la solicitud';
  }

  console.error('❌ API Error:', errorData);
  return errorData;
};

export const validateResponse = (response) => {
  if (!response) {
    throw new Error('Respuesta vacía del servidor');
  }
  
  if (response.success === false) {
    throw new Error(response.message || 'Error en la operación');
  }
  
  return response;
};

export const extractPaginationData = (response) => {
  if (!response || !response.pagination) {
    return {
      data: response?.data || [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        pages: 0,
      },
    };
  }
  
  return {
    data: response.data || [],
    pagination: response.pagination,
  };
};