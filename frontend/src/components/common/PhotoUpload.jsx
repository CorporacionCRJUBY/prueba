/**
 * ============================================
 * PHOTO UPLOAD - Componente de carga de fotos accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';

const MAX_SIZE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const PhotoUpload = ({ 
  fotoUrl, 
  iniciales = '👤', 
  onUpload, 
  size = 120, 
  editable = true,
  ariaLabel = 'Foto de perfil'
}) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {return;}

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Formato no permitido. Usa JPG, PNG, WEBP o GIF');
      return;
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`La imagen no debe superar ${MAX_SIZE_MB}MB`);
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      setPreview(base64);
      setUploading(true);
      try {
        await onUpload(base64);
        toast.success('Foto actualizada exitosamente');
      } catch (error) {
        setPreview(null);
        const message = error.response?.data?.message || error.message || 'Error al subir la foto';
        toast.error(message);
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      toast.error('No se pudo leer el archivo seleccionado');
    };
    reader.readAsDataURL(file);
  };

  const imagenMostrada = preview || fotoUrl;

  const handleKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && editable && !uploading) {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className="photo-upload" style={{ width: size }}>
      <div
        className={`photo-upload-circle${editable ? ' is-editable' : ''}`}
        style={{ width: size, height: size }}
        onClick={() => editable && !uploading && inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        role={editable ? 'button' : 'img'}
        tabIndex={editable ? 0 : -1}
        aria-label={editable ? `${ariaLabel} - Clic para cambiar` : ariaLabel}
      >
        {imagenMostrada ? (
          <img src={imagenMostrada} alt={ariaLabel} />
        ) : (
          <span style={{ fontSize: size * 0.35 }} aria-hidden="true">{iniciales}</span>
        )}
        {uploading && (
          <div className="photo-upload-overlay">
            <span className="photo-upload-spinner" aria-label="Subiendo..." />
          </div>
        )}
        {editable && !uploading && (
          <div className="photo-upload-badge" aria-hidden="true">📷</div>
        )}
      </div>
      {editable && (
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          aria-label="Seleccionar foto de perfil"
        />
      )}
      
    </div>
  );
};

export default PhotoUpload;