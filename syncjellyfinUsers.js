import axios from "axios";
import dotenv from "dotenv";

import { delay } from "./utils/delay.js";
dotenv.config();

const jellyfinAuthHeaders = () => ({
  Authorization: `MediaBrowser Token="${process.env.JELLYFIN_API}"`
});

export async function syncWatchedItems( sourceUserId, targetUserId) {

    const sourceResponse = await axios.get(
      `${process.env.JELLYFIN_URL}/Users/${sourceUserId}/Items`,
      {
        params: {
          Recursive: true,
          Filters: "IsPlayed",
          IncludeItemTypes: "Episode",
          IncludeUserData: true,
          Fields: "ProviderIds,Path,MediaSources"
        },
        headers: jellyfinAuthHeaders()
      }
    );


const destinationResponse = await axios.get(
      `${process.env.JELLYFIN_URL}/Users/${targetUserId}/Items`,
      {
        params: {
          Recursive: true,
          Filters: "IsPlayed",
          IncludeItemTypes: "Episode",
          IncludeUserData: true,
          Fields: "ProviderIds,Path,MediaSources"
        },
        headers: jellyfinAuthHeaders()
      }
    );


  const sourceItems = sourceResponse.data.Items;
  const destinationItems = destinationResponse.data.Items;

  const destinationWatchedIds = new Set(
    destinationItems.map(item => item.Id)
  );

  console.log(
    `Source watched: ${sourceItems.length}`
  );

  console.log(
    `Destination watched: ${destinationItems.length}`
  );

  let synced = 0;

  for (const item of sourceItems) {
    if (destinationWatchedIds.has(item.Id)) {
      continue;
    }

    try {
await delay(100,true);
await axios.post(
  `${process.env.JELLYFIN_URL}/Users/${targetUserId}/PlayedItems/${item.Id}`,
  {},
  {
    headers: jellyfinAuthHeaders()
  }
);
      synced++;

      console.log(`Synced: ${item.Name}`);
    } catch (error) {
      console.error(
        `Failed: ${item.Name}`,
        error.message
      );
    }
  }

  console.log(`Synced ${synced} new watched items`);

  return {
    sourceWatched: sourceItems.length,
    destinationWatched: destinationItems.length,
    synced
  };
}
