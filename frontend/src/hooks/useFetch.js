/**
 * ============================================
 * USE FETCH - Hooks para peticiones HTTP
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Hooks para manejar peticiones fetch y mutaciones
 * ============================================
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import toast from 'react-hot-toast';

/**
 * Hook para manejar peticiones fetch con estado de carga y errores
 * 
 * @param {Function} fetchFn - Función que realiza la petición
 * @param {Object} options - Opciones de configuración
 * @param {boolean} options.enabled - Si la petición debe ejecutarse automáticamente
 * @param {boolean} options.showError - Si debe mostrar errores en toast
 * @param {*} options.initialData - Datos iniciales
 * @param {Array} options.dependencies - Dependencias para re-ejecutar
 * @param {Function} options.onSuccess - Callback en éxito
 * @param {Function} options.onError - Callback en error
 * @param {Function} options.onFinally - Callback al finalizar
 * @returns {Object} { data, loading, error, refetch, reset, setData, isSuccess, isError }
 */
export const useFetch = (fetchFn, options = {}) => {
  const {
    enabled = true,
    showError = true,
    initialData = null,
    dependencies = [],
    onSuccess,
    onError,
    onFinally,
  } = options;

  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  
  // Guardar fetchFn en un ref para evitar dependencias
  const fetchFnRef = useRef(fetchFn);
  fetchFnRef.current = fetchFn;
  
  // Guardar callbacks en refs
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const onFinallyRef = useRef(onFinally);
  
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;
  onFinallyRef.current = onFinally;
  
  // Convertir dependencias a string para comparación estable
  const depsString = JSON.stringify(dependencies);
  const depsRef = useRef(depsString);

  // Efecto de montaje/desmontaje
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Función para realizar la petición
  const fetchData = useCallback(async () => {
    // Cancelar petición anterior si existe
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Crear nuevo AbortController
    abortControllerRef.current = new AbortController();

    try {
      if (mountedRef.current) {
        setLoading(true);
        setError(null);
      }

      const response = await fetchFnRef.current({ 
        signal: abortControllerRef.current.signal 
      });

      // Verificar si el componente sigue montado
      if (!mountedRef.current) {return;}

      // Extraer datos de la respuesta de axios
      const responseData = response?.data !== undefined ? response.data : response;
      
      setData(responseData);
      setError(null);
      
      if (onSuccessRef.current) {
        onSuccessRef.current(responseData);
      }

      return responseData;
    } catch (err) {
      // Si es un error de aborto, no mostrar error
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        console.log('Fetch aborted');
        return;
      }

      if (!mountedRef.current) {return;}

      const errorMessage = err.response?.data?.message || err.message || 'Error al cargar datos';
      
      if (mountedRef.current) {
        setError(errorMessage);
        
        if (showError) {
          toast.error(errorMessage);
        }
        
        if (onErrorRef.current) {
          onErrorRef.current(err);
        }
      }

      return Promise.reject(err);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        if (onFinallyRef.current) {
          onFinallyRef.current();
        }
      }
    }
  }, [showError]);

  // Efecto para ejecutar la petición
  useEffect(() => {
    if (enabled) {
      fetchData();
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [enabled, fetchData, depsString]);

  // Función para refrescar los datos
  const refetch = useCallback(() => {
    return fetchData();
  }, [fetchData]);

  // Función para resetear el estado
  const reset = useCallback(() => {
    setData(initialData);
    setError(null);
    setLoading(false);
  }, [initialData]);

  // Función para actualizar los datos manualmente
  const setDataManually = useCallback((newData) => {
    setData(newData);
  }, []);

  // Valores memoizados para evitar re-renderizados innecesarios
  return useMemo(() => ({
    data,
    loading,
    error,
    refetch,
    reset,
    setData: setDataManually,
    isSuccess: !error && !loading && data !== null,
    isError: !!error,
  }), [data, loading, error, refetch, reset, setDataManually]);
};

/**
 * Hook para manejar mutaciones (POST, PUT, DELETE)
 * 
 * @param {Function} mutationFn - Función que realiza la mutación
 * @param {Object} options - Opciones de configuración
 * @param {boolean} options.showError - Si debe mostrar errores en toast
 * @param {boolean} options.showSuccess - Si debe mostrar éxito en toast
 * @param {Function} options.onSuccess - Callback en éxito
 * @param {Function} options.onError - Callback en error
 * @param {Function} options.onFinally - Callback al finalizar
 * @returns {Object} { execute, loading, data, error, reset, isSuccess, isError }
 */
export const useMutation = (mutationFn, options = {}) => {
  const {
    showError = true,
    showSuccess = true,
    onSuccess,
    onError,
    onFinally,
  } = options;

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  
  // Guardar mutationFn en un ref
  const mutationFnRef = useRef(mutationFn);
  mutationFnRef.current = mutationFn;
  
  // Guardar callbacks en refs
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const onFinallyRef = useRef(onFinally);
  
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;
  onFinallyRef.current = onFinally;

  const execute = useCallback(async (variables) => {
    try {
      setLoading(true);
      setError(null);

      const response = await mutationFnRef.current(variables);
      
      // Extraer datos de la respuesta de axios
      const responseData = response?.data !== undefined ? response.data : response;
      
      setData(responseData);
      
      if (showSuccess) {
        toast.success('Operación completada exitosamente');
      }
      
      if (onSuccessRef.current) {
        onSuccessRef.current(responseData);
      }

      return { success: true, data: responseData };
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al realizar la operación';
      setError(errorMessage);
      
      if (showError) {
        toast.error(errorMessage);
      }
      
      if (onErrorRef.current) {
        onErrorRef.current(err);
      }

      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
      if (onFinallyRef.current) {
        onFinallyRef.current();
      }
    }
  }, [showError, showSuccess]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return useMemo(() => ({
    execute,
    loading,
    data,
    error,
    reset,
    isSuccess: !error && !loading && data !== null,
    isError: !!error,
  }), [execute, loading, data, error, reset]);
};

export default useFetch;