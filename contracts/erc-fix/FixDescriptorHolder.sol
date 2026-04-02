// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.17;

import "./FixDescriptorLib.sol";
import "./IFixDescriptor.sol";

/// @title FixDescriptorHolder
/// @notice Holds FixDescriptorKit state for a single token; only the bound token may mutate state
/// @dev The token must enforce `onlyOwner` (or equivalent) before forwarding `setFixDescriptor` here.
///      When the token calls this contract, `msg.sender` is the token address, not the EOA owner.
contract FixDescriptorHolder is IFixDescriptor {
    using FixDescriptorLib for FixDescriptorLib.Storage;

    address public immutable asset;
    FixDescriptorLib.Storage private _fix;

    modifier onlyAsset() {
        require(msg.sender == asset, "ERC-FIX: not token");
        _;
    }

    constructor(address asset_) {
        require(asset_ != address(0), "ERC-FIX: zero asset");
        asset = asset_;
    }

    /// @dev Callable only by the bound token (which should gate with `onlyOwner`).
    function setFixDescriptor(IFixDescriptor.FixDescriptor calldata descriptor) external onlyAsset {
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
