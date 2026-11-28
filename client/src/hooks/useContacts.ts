import { useEffect, useState } from "react";
import { getContacts } from "../lib/api";
import { Contacts } from "../lib/schema";

export function useContacts() {
  const [contacts, setContacts] = useState<Contacts>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getContacts()
      .then(setContacts)
      .catch((err) => console.error("Failed to load contacts:", err))
      .finally(() => setLoading(false));
  }, []);

  return { contacts, loading };
}
