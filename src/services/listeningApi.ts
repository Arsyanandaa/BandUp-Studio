
const URL = "https://reqres.in/api/users";

interface RawItem {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  avatar: string;
}

const toItem = (raw: RawItem): Item => ({
  id: String(raw.id),
  title: `${raw.first_name} ${raw.last_name}`,
  subtitle: "",
  body: raw.email,
});

export interface Item {
  id: string;
  title: string;
  subtitle: string;
  body: string;
}

interface RawResponse {
  data: RawItem[];
}

export async function fetchItems(): Promise<Item[]> {
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`Request gagal (${res.status})`);
  const data: RawResponse = await res.json();
  return data.data.map(toItem);
}

export function fetchItemsPromise(): Promise<Item[]> {
  return new Promise((resolve, reject) => {
    fetch(URL)
      .then((res) => {
        if (!res.ok) {
          reject(new Error(`Request gagal (${res.status})`));
          return null;
        }
        return res.json() as Promise<RawResponse>;
      })
      .then((data) => {
        if (data) resolve(data.data.map(toItem));
      })
      .catch(reject);
  });
}