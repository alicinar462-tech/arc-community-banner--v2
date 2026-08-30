const PINATA_UPLOAD_URL =
  "https://uploads.pinata.cloud/v3/files";

type PinataUploadResponse = {
  data?: {
    cid?: string;
    id?: string;
    name?: string;
  };
  error?: string;
};

function response(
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
      "PINATA_JWT is not configured"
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

  const pinataResponse =
    await fetch(
      PINATA_UPLOAD_URL,
      {
        method: "POST",
        headers: {
          Authorization:
            `Bearer ${jwt}`,
        },
        body: form,
      }
    );

  const result =
    (await pinataResponse.json()) as
      PinataUploadResponse;

  if (
    !pinataResponse.ok ||
    !result.data?.cid
  ) {
    throw new Error(
      result.error ||
        `Pinata upload failed with status ${pinataResponse.status}`
    );
  }

  return result.data.cid;
}

export default async function handler(
  request: Request
): Promise<Response> {

  if (
    request.method !== "POST"
  ) {
    return response(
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
      return response(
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

    if (
      !(file instanceof File)
    ) {
      return response(
        {
          error:
            "Banner file is required",
        },
        400
      );
    }

    if (
      !file.type.startsWith(
        "image/"
      )
    ) {
      return response(
        {
          error:
            "Only image files are allowed",
        },
        400
      );
    }

    if (file.size === 0) {
      return response(
        {
          error:
            "The uploaded image is empty",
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
      return response(
        {
          error:
            "Banner image must be smaller than 10 MB",
        },
        400
      );
    }

    /*
     * Upload banner image
     */

    const imageCid =
      await uploadToPinata(
        file,
        "community-banner"
      );

    /*
     * Build NFT metadata
     */

    const metadata = {
      name:
        name ||
        "Community Banner",

      description:
        "A customizable Community Banner.",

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

    /*
     * Convert metadata to File
     */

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
     * Upload metadata
     */

    const metadataCid =
      await uploadToPinata(
        metadataFile,
        "community-banner-metadata"
      );

    /*
     * Return both CIDs
     */

    return response({
      success: true,

      imageCid,

      metadataCid,

      imageUri:
        `ipfs://${imageCid}`,

      metadataUri:
        `ipfs://${metadataCid}`,
    });

  } catch (error) {

    console.error(
      "Community Banner upload error:",
      error
    );

    return response(
      {
        success: false,

        error:
          error instanceof Error
            ? error.message
            : "Upload failed",
      },

      500
    );
  }
}