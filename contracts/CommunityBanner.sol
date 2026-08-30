// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

contract CommunityBanner is ERC721URIStorage {
    uint256 private _nextTokenId;

    constructor()
        ERC721("Community Banner", "CBNR")
    {}

    function mint(string memory metadataURI)
        external
        returns (uint256)
    {
        uint256 tokenId = _nextTokenId;

        _nextTokenId++;

        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, metadataURI);

        return tokenId;
    }

    function totalMinted()
        external
        view
        returns (uint256)
    {
        return _nextTokenId;
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}