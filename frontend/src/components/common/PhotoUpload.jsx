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
        className="photo-upload-circle"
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
      <style>{`
        .photo-upload-circle {
          position: relative;
          border-radius: 50%;
          overflow: hidden;
          background: linear-gradient(135deg, var(--primary-500), var(--primary-600));
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: var(--font-weight-bold);
          cursor: ${editable ? 'pointer' : 'default'};
          border: 3px solid var(--bg-card);
          box-shadow: var(--shadow-md);
          flex-shrink: 0;
          transition: all 0.3s ease;
        }
        .photo-upload-circle:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 3px;
        }
        .photo-upload-circle:hover {
          transform: ${editable ? 'scale(1.02)' : 'none'};
          box-shadow: var(--shadow-lg);
        }
        .photo-upload-circle img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .photo-upload-badge {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 32%;
          height: 32%;
          min-width: 28px;
          min-height: 28px;
          background: var(--primary-500);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          border: 2px solid var(--bg-card);
          box-shadow: var(--shadow-sm);
        }
        .photo-upload-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .photo-upload-spinner {
          width: 28px;
          height: 28px;
          border: 3px solid rgba(255,255,255,0.4);
          border-top-color: white;
          border-radius: 50%;
          animation: photo-upload-spin 0.7s linear infinite;
        }
        @keyframes photo-upload-spin {
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .photo-upload-circle {
            transition: none;
          }
          .photo-upload-circle:hover {
            transform: none;
          }
          .photo-upload-spinner {
            animation: none;
          }
        }
        @media (prefers-contrast: high) {
          .photo-upload-circle {
            border: 3px solid var(--text-primary);
          }
          .photo-upload-circle:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default PhotoUpload;