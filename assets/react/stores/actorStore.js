import { create } from 'zustand';
import { getRequestHeaders } from '../services/data';
import { setTotal } from './paginatorStore';

const useActorStore = create((set, get) => ({
  actors: [],
  getActors: async (page = 1, keywords = '', order = null) => {
    let url = `/api/actors?page=${page}&name=${encodeURIComponent(keywords)}`;
    if (order !== null) url += '&' + order;
    try {
      let response = await fetch(url, {
        method: 'GET',
        headers: getRequestHeaders(),
      });
      response = await response.json();
      if (response['hydra:member']) {
        set(() => ({ actors: response['hydra:member'] }));
        setTotal(response['hydra:totalItems']);
      }
    } catch {}
  },
  editActor: async (data, id) => {
    try {
      let response = await fetch(`/api/actors${id === null ? '' : '/' + id}`, {
        method: id === null ? 'POST' : 'PATCH',
        headers: getRequestHeaders(),
        body: JSON.stringify(data),
      });
      const jsonResponse = await response.json();
      if (response.ok && jsonResponse['id']) {
        if (id === null) set(() => ({ actors: [jsonResponse, ...get().actors] }));
        else {
          set(() => ({
            actors: get().actors.map((actor) => {
              if (actor.id === id) return jsonResponse;
              return actor;
            }),
          }));
        }
      }
    } catch {}
  },
}));
export default useActorStore;

export const getActorsName = async () => {
  try {
    let response = await fetch(`/api/actors/name`, {
      method: 'GET',
      headers: getRequestHeaders(),
    });
    response = await response.json();
    return response['hydra:member'] ?? [];
  } catch {}
};

export const getActorById = async (id) => {
  try {
    let response = await fetch(`/api/actors/${id}`, {
      method: 'GET',
      headers: getRequestHeaders(),
    });
    const jsonResponse = await response.json();
    if (response.ok && jsonResponse['id']) return jsonResponse;
  } catch {}
};
