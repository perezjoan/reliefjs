import fs from "fs";
import path from "path";
import { resolveWorkingFolder } from "./working-folder-service";

async function dataFile(): Promise<string> {
  return path.join(await resolveWorkingFolder(), "data/uploaded_avatars.json");
}

export interface Avatar {
  id: string;
  url: string;
  fileHash: string;
  name: string;
  image?: string;
  urlCompressed: string;
  createdAt: number;
}

export class AvatarService {
  private static async readAvatars(): Promise<Avatar[]> {
    const file = await dataFile();
    try {
      if (!fs.existsSync(file)) {
        // Ensure directory exists
        const dir = path.dirname(file);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(file, "[]", "utf-8");
        return [];
      }
      const data = fs.readFileSync(file, "utf-8");
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  private static async writeAvatars(avatars: Avatar[]): Promise<void> {
    const file = await dataFile();
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(file, JSON.stringify(avatars, null, 2), "utf-8");
  }

  private static generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  static async getAvatars(): Promise<Avatar[]> {
    return this.readAvatars();
  }

  static async getAvatarByHash(
    fileHash: string
  ): Promise<{ url: string; urlCompressed: string | null; image?: string } | false> {
    const avatars = await this.readAvatars();
    const avatar = avatars.find((a) => a.fileHash === fileHash);
    if (!avatar) return false;
    return {
      url: avatar.url,
      urlCompressed: avatar.urlCompressed || null,
      image: avatar.image,
    };
  }

  static async setAvatarData(payload: {
    url: string;
    fileHash: string;
    name: string;
    urlCompressed: string;
    image?: string;
  }): Promise<{ id: string }> {
    const avatars = await this.readAvatars();
    const id = this.generateId();
    const newAvatar: Avatar = {
      id,
      ...payload,
      createdAt: Date.now(),
    };
    avatars.push(newAvatar);
    await this.writeAvatars(avatars);
    return { id };
  }

  static async editAvatar(avatarId: string, updates: { name?: string }): Promise<boolean> {
    const avatars = await this.readAvatars();
    const index = avatars.findIndex((a) => a.id === avatarId);
    if (index === -1) {
      throw new Error("Avatar not found");
    }
    if (updates.name !== undefined) {
      avatars[index].name = updates.name;
    }
    await this.writeAvatars(avatars);
    return true;
  }

  static async deleteAvatar(avatarId: string): Promise<boolean> {
    const avatars = await this.readAvatars();
    const index = avatars.findIndex((a) => a.id === avatarId);
    if (index === -1) {
      throw new Error("Avatar not found");
    }
    avatars.splice(index, 1);
    await this.writeAvatars(avatars);
    return true;
  }

  static async verifyUserAvatarHash(fileHash: string): Promise<boolean> {
    const avatars = await this.readAvatars();
    return !avatars.some((a) => a.fileHash === fileHash);
  }
}
