export type RoomRole = 'AUCTIONEER' | 'PARTICIPANT';

const memory = new Map<string, string>();

function read(key: string) {
  try {
    return memory.get(key) ?? localStorage.getItem(key) ?? '';
  } catch {
    return memory.get(key) ?? '';
  }
}

function store(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // The user can still copy their private code when browser storage is blocked.
  }
}

function codeKey(room: string, role: RoomRole, name: string) {
  const seat = role === 'AUCTIONEER' ? 'host' : 'team:' + name.trim().toLowerCase();
  return 'ipl:' + room + ':' + seat;
}

export function lastName(room: string, role: RoomRole) {
  return read('ipl:' + room + ':last:' + role);
}

export function savedCode(room: string, role: RoomRole, name: string) {
  return read(codeKey(room, role, name));
}

export function saveCode(room: string, role: RoomRole, name: string, code: string) {
  store(codeKey(room, role, name), code);
  store('ipl:' + room + ':last:' + role, name);
}
