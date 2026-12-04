type DatabaseError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

/** Return a useful, non-sensitive explanation for common Supabase save errors. */
export function productSaveError(error: DatabaseError) {
  if (error.code === "23502") {
    const column = error.message?.match(/null value in column [\"']([^\"']+)[\"']/i)?.[1];
    const field = column ? ` « ${column} »` : "";
    return `La base exige la colonne${field} pour chaque variante, mais le formulaire ne l’envoie pas. Le schéma Supabase de product_variants doit être aligné avec l’application.`;
  }

  switch (error.code) {
    case "42501":
      return "Supabase refuse l’enregistrement des variantes. Vérifie que ton compte est admin et que la migration Supabase est appliquée.";
    case "23505":
      return "Cette combinaison taille/couleur existe déjà. Garde une seule ligne par combinaison.";
    case "23514":
      return "Une variante ne respecte pas les règles de stock ou de prix. Vérifie les valeurs saisies.";
    case "23503":
      return "La collection ou le produit lié à cette variante n’existe plus. Recharge la page et réessaie.";
    case "42P01":
    case "42703":
    case "PGRST204":
    case "PGRST205":
      return "Le schéma Supabase du catalogue n’est pas à jour. Exécute la migration du projet dans Supabase SQL Editor, puis recharge cette page.";
    default:
      return `Supabase n’a pas enregistré les variantes${error.code ? ` (code ${error.code})` : ""}. Vérifie la migration et les droits admin, puis réessaie.`;
  }
}

export function logProductSaveError(context: string, error: DatabaseError) {
  // Keep database details in the server terminal only, never expose them to shoppers.
  console.error(context, {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });
}
