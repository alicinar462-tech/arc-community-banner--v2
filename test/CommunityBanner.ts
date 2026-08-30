import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { getAddress } from "viem";

describe("CommunityBanner", async function () {
  const { viem } = await network.getOrCreate();

  async function deployFixture() {
    const publicClient = await viem.getPublicClient();
    const [owner, secondAccount] =
      await viem.getWalletClients();

    const contract =
      await viem.deployContract("CommunityBanner");

    return {
      contract,
      publicClient,
      owner,
      secondAccount,
    };
  }

  it("should have the correct name and symbol", async function () {
    const { contract } =
      await deployFixture();

    const name =
      await contract.read.name();

    const symbol =
      await contract.read.symbol();

    assert.equal(
      name,
      "Community Banner"
    );

    assert.equal(
      symbol,
      "CBNR"
    );
  });

  it("should mint the first NFT to the caller", async function () {
    const {
      contract,
      owner,
    } = await deployFixture();

    const metadataURI =
      "ipfs://example-metadata-001";

    await contract.write.mint(
      [metadataURI],
      {
        account: owner.account,
      }
    );

    const totalMinted =
      await contract.read.totalMinted();

    const tokenOwner =
      await contract.read.ownerOf([0n]);

    const storedURI =
      await contract.read.tokenURI([0n]);

    assert.equal(
      totalMinted,
      1n
    );

    assert.equal(
      getAddress(tokenOwner),
      getAddress(
        owner.account.address
      )
    );

    assert.equal(
      storedURI,
      metadataURI
    );
  });

  it("should mint multiple NFTs with unique token IDs", async function () {
    const {
      contract,
      owner,
      secondAccount,
    } = await deployFixture();

    const firstMetadata =
      "ipfs://banner-001";

    const secondMetadata =
      "ipfs://banner-002";

    await contract.write.mint(
      [firstMetadata],
      {
        account: owner.account,
      }
    );

    await contract.write.mint(
      [secondMetadata],
      {
        account:
          secondAccount.account,
      }
    );

    const totalMinted =
      await contract.read.totalMinted();

    const firstOwner =
      await contract.read.ownerOf([0n]);

    const secondOwner =
      await contract.read.ownerOf([1n]);

    const firstURI =
      await contract.read.tokenURI([0n]);

    const secondURI =
      await contract.read.tokenURI([1n]);

    assert.equal(
      totalMinted,
      2n
    );

    assert.equal(
      getAddress(firstOwner),
      getAddress(
        owner.account.address
      )
    );

    assert.equal(
      getAddress(secondOwner),
      getAddress(
        secondAccount.account.address
      )
    );

    assert.equal(
      firstURI,
      firstMetadata
    );

    assert.equal(
      secondURI,
      secondMetadata
    );
  });

  it("should assign every minted NFT to the wallet that calls mint", async function () {
    const {
      contract,
      owner,
      secondAccount,
    } = await deployFixture();

    await contract.write.mint(
      ["ipfs://owner-banner"],
      {
        account: owner.account,
      }
    );

    await contract.write.mint(
      ["ipfs://second-banner"],
      {
        account:
          secondAccount.account,
      }
    );

    const ownerOfFirst =
      await contract.read.ownerOf([0n]);

    const ownerOfSecond =
      await contract.read.ownerOf([1n]);

    assert.equal(
      getAddress(ownerOfFirst),
      getAddress(
        owner.account.address
      )
    );

    assert.equal(
      getAddress(ownerOfSecond),
      getAddress(
        secondAccount.account.address
      )
    );
  });
});