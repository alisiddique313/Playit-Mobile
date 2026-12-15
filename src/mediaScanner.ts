import * as MediaLibrary from "expo-media-library";
import { LocalMedia, markMediaScanComplete, replaceMediaLibrary } from "./database";

export type ScanResult = {
  items: LocalMedia[];
  permissionGranted: boolean;
};

export async function scanDeviceMedia(mediaType?: "audio" | "video"): Promise<ScanResult> {
  const requestedTypes: MediaLibrary.GranularPermission[] = mediaType ? [mediaType] : ["audio", "video"];
  const permission = await MediaLibrary.requestPermissionsAsync(false, requestedTypes);

  if (!permission.granted) {
    return { items: [], permissionGranted: false };
  }

  const collected: LocalMedia[] = [];
  let after: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const page = await MediaLibrary.getAssetsAsync({
      first: 100,
      after,
      mediaType: mediaType
        ? [mediaType === "video" ? MediaLibrary.MediaType.video : MediaLibrary.MediaType.audio]
        : [MediaLibrary.MediaType.audio, MediaLibrary.MediaType.video],
      sortBy: [MediaLibrary.SortBy.creationTime]
    });

    for (const asset of page.assets) {
      const mediaType = asset.mediaType === MediaLibrary.MediaType.audio ? "audio" : "video";
      collected.push({
        id: asset.id,
        uri: asset.uri,
        filename: asset.filename || "Unknown media",
        mediaType,
        duration: asset.duration || 0,
        modifiedAt: asset.modificationTime || asset.creationTime || 0
      });
    }

    hasNextPage = page.hasNextPage;
    after = page.endCursor ?? undefined;
    if (!after) hasNextPage = false;
  }

  await replaceMediaLibrary(collected, mediaType);
  await markMediaScanComplete(mediaType);
  return { items: collected, permissionGranted: true };
}