export const avataresCatalogo = Array.from({ length: 14 }, (_, i) => `avatar${i + 1}.png`);
export const avatarPredeterminado = avataresCatalogo[0];
export const avatarPersonalizado = /^foto-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/;
