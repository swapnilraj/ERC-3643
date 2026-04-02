// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "./FixDescriptorLib.sol";
import "./IFixDescriptor.sol";
import "./IOwnable.sol";

/// @title FixDescriptorHolder
/// @notice Holds FixDescriptorKit state for a single token; token owner may update descriptor
contract FixDescriptorHolder is IFixDescriptor {
    using FixDescriptorLib for FixDescriptorLib.Storage;

    address public immutable asset;
    FixDescriptorLib.Storage private _fix;

    modifier onlyAssetOwner() {
        require(msg.sender == IOwnable(asset).owner(), "ERC-FIX: not token owner");
        _;
    }

    constructor(address asset_) {
        require(asset_ != address(0), "ERC-FIX: zero asset");
        asset = asset_;
    }

    /// @dev Callable by token owner; updates descriptor on this holder
    function setFixDescriptor(IFixDescriptor.FixDescriptor calldata descriptor) external onlyAssetOwner {
        _fix.setDescriptor(descriptor);
    }

    function getFixDescriptor() external view override returns (IFixDescriptor.FixDescriptor memory) {
        return _fix.getDescriptor();
    }

    function getFixRoot() external view override returns (bytes32) {
        return _fix.getRoot();
    }

    function verifyField(
        bytes calldata pathCBOR,
        bytes calldata value,
        bytes32[] calldata proof,
        bool[] calldata directions
    ) external view override returns (bool) {
        return _fix.verifyFieldProof(pathCBOR, value, proof, directions);
    }

    function getDescriptorEngine() external view override returns (address) {
        return address(this);
    }

    function getFixSBEChunk(uint256 start, uint256 size) external view returns (bytes memory) {
        return _fix.getFixSBEChunk(start, size);
    }
}
