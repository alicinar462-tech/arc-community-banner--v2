const PINATA_UPLOAD_URL =
  "https://uploads.pinata.cloud/v3/files";

type UploadResponse = {
  data?: {
    cid?: string;
    id?: string;
    name?: string;
  };
  error?: string;
  message?: string;
};

function json(
  data: unknown,
  status = 200
) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function uploadToPinata(
  file: File,
  name: string
): Promise<string> {

  const jwt =
    process.env.PINATA_JWT;

  if (!jwt) {
    throw new Error(
      "PINATA_JWT is not configured in Vercel."
    );
  }

  const form =
    new FormData();

  form.append(
    "network",
    "public"
  );

  form.append(
    "file",
    file,
    file.name
  );

  form.append(
    "name",
    name
  );

  const controller =
    new AbortController();

  const timeout =
    setTimeout(
      () => controller.abort(),
      30000
    );

  let response: Response;

  try {

    response =
      await fetch(
        PINATA_UPLOAD_URL,
        {
          method: "POST",

          headers: {
            Authorization:
              `Bearer ${jwt}`,
          },

          body: form,

          signal:
            controller.signal,
        }
      );

  } catch (error) {

    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      throw new Error(
        "Pinata upload timed out after 30 seconds."
      );
    }

    throw new Error(
      error instanceof Error
        ? `Pinata connection failed: ${error.message}`
        : "Pinata connection failed."
    );

  } finally {

    clearTimeout(timeout);

  }


  const raw =
    await response.text();

  let result:
    UploadResponse = {};

  if (raw) {

    try {

      result =
        JSON.parse(raw);

    } catch {

      throw new Error(
        `Pinata returned an invalid response: ${raw.slice(0, 300)}`
      );

    }

  }


  if (
    !response.ok
  ) {

    throw new Error(
      result.error ||
      result.message ||
      `Pinata upload failed with HTTP ${response.status}.`
    );

  }


  if (
    !result.data?.cid
  ) {

    throw new Error(
      "Pinata upload succeeded but no CID was returned."
    );

  }


  return result.data.cid;
}


export default {

  async fetch(
    request: Request
  ) {

    if (
      request.method !== "POST"
    ) {

      return json(
        {
          error:
            "Method not allowed",
        },
        405
      );

    }


    try {

      const contentType =
        request.headers.get(
          "content-type"
        ) || "";


      if (
        !contentType.includes(
          "multipart/form-data"
        )
      ) {

        return json(
          {
            error:
              "Content-Type must be multipart/form-data",
          },
          400
        );

      }


      const formData =
        await request.formData();


      const file =
        formData.get("file");


      if (
        !(file instanceof File)
      ) {

        return json(
          {
            error:
              "Banner file is required.",
          },
          400
        );

      }


      if (
        !file.type.startsWith(
          "image/"
        )
      ) {

        return json(
          {
            error:
              "Only image files are allowed.",
          },
          400
        );

      }


      if (
        file.size === 0
      ) {

        return json(
          {
            error:
              "The uploaded image is empty.",
          },
          400
        );

      }


      const maxFileSize =
        10 * 1024 * 1024;


      if (
        file.size >
        maxFileSize
      ) {

        return json(
          {
            error:
              "Banner image must be smaller than 10 MB.",
          },
          400
        );

      }


      const name =
        String(
          formData.get("name") ||
          "Community Banner"
        ).trim();


      const username =
        String(
          formData.get("username") ||
          ""
        ).trim();


      const location =
        String(
          formData.get("location") ||
          ""
        ).trim();


      const chapter =
        String(
          formData.get("chapter") ||
          ""
        ).trim();


      const country =
        String(
          formData.get("country") ||
          ""
        ).trim();


      /*
       * 1. Upload PNG
       */

      const imageCid =
        await uploadToPinata(
          file,
          "community-banner"
        );


      /*
       * 2. Create NFT metadata
       */

      const metadata = {

        name,

        description:
          "A customizable Community Banner NFT.",

        image:
          `ipfs://${imageCid}`,

        attributes: [

          {
            trait_type:
              "Username",

            value:
              username ||
              "Not specified",
          },

          {
            trait_type:
              "Location",

            value:
              location ||
              "Not specified",
          },

          {
            trait_type:
              "Chapter",

            value:
              chapter ||
              "Not specified",
          },

          {
            trait_type:
              "Country",

            value:
              country ||
              "Not specified",
          },

        ],

      };


      const metadataFile =
        new File(
          [
            JSON.stringify(
              metadata,
              null,
              2
            ),
          ],

          "metadata.json",

          {
            type:
              "application/json",
          }
        );


      /*
       * 3. Upload metadata
       */

      const metadataCid =
        await uploadToPinata(
          metadataFile,
          "community-banner-metadata"
        );


      /*
       * 4. Return both CIDs
       */

      return json({

        success:
          true,

        imageCid,

        metadataCid,

        imageUri:
          `ipfs://${imageCid}`,

        metadataUri:
          `ipfs://${metadataCid}`,

      });

    } catch (
      error
    ) {

      console.error(
        "Community Banner upload error:",
        error
      );


      return json(
        {
          success:
            false,

          error:
            error instanceof Error
              ? error.message
              : "Upload failed.",
        },

        500
      );

    }

  },

};