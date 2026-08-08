import React, { useState, useRef } from 'react';
import { uploadPhotoFile } from '../lib/api';

interface PhotoUploadModalProps {
  onAddPhoto: (url: string, caption: string) => void;
  onClose: () => void;
}

export const PhotoUploadModal: React.FC<PhotoUploadModalProps> = ({
  onAddPhoto,
  onClose,
}) => {
  const [caption, setCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileToUpload(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileToUpload && !previewUrl) return;

    setIsUploading(true);
    try {
      let finalUrl = previewUrl || '';
      if (fileToUpload) {
        finalUrl = await uploadPhotoFile(fileToUpload);
      }
      onAddPhoto(finalUrl, caption || 'Foto da OS');
      onClose();
    } catch (err) {
      console.error(err);
      alert('Erro ao carregar fotografia');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#fbf9fa] border border-[#c4c6cd] rounded-2xl p-5 w-full max-w-md shadow-2xl relative">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#c4c6cd]">
          <h3 className="font-bold text-[#041627] text-base flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006397]">photo_camera</span>
            Anexar Fotografia à OS
          </h3>
          <button
            onClick={onClose}
            className="text-[#44474c] hover:bg-[#e9e7e9] p-1.5 rounded-full cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Hidden Inputs for Camera and File selection */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {!previewUrl ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center p-6 bg-white border-2 border-dashed border-[#006397] rounded-xl hover:bg-[#5cb8fd]/10 transition-colors cursor-pointer text-center"
              >
                <span className="material-symbols-outlined text-3xl text-[#006397] mb-1">
                  photo_camera
                </span>
                <span className="text-xs font-bold text-[#041627]">Tirar Foto</span>
                <span className="text-[10px] text-[#74777d]">Abre a câmera</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center p-6 bg-white border-2 border-dashed border-[#c4c6cd] rounded-xl hover:bg-[#e9e7e9] transition-colors cursor-pointer text-center"
              >
                <span className="material-symbols-outlined text-3xl text-[#44474c] mb-1">
                  upload_file
                </span>
                <span className="text-xs font-bold text-[#041627]">Arquivo</span>
                <span className="text-[10px] text-[#74777d]">Galeria ou PC</span>
              </button>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-[#c4c6cd] bg-black max-h-60 flex items-center justify-center">
              <img src={previewUrl} alt="Preview" className="max-h-60 object-contain w-full" />
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl(null);
                  setFileToUpload(null);
                }}
                className="absolute top-2 right-2 bg-black/70 text-white rounded-full p-1 hover:bg-rose-600 transition-colors"
                title="Remover e escolher outra"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#44474c] mb-1">
              Legenda / Descrição da Foto
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ex: Placa com trilha rompedora, Placa do veículo, etc."
              className="w-full bg-white border border-[#c4c6cd] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#006397]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-[#c4c6cd] text-[#44474c] hover:bg-[#e9e7e9] rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!previewUrl || isUploading}
              className="px-5 py-2 text-xs font-semibold bg-[#041627] text-white hover:bg-[#1a2b3c] rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isUploading ? 'Anexando...' : 'Salvar Foto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
